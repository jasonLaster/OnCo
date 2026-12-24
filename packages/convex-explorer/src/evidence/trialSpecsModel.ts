/**
 * Pure filter, facet-counting, and URL-state model for the Trial Specs Explorer (`/trials`).
 *
 * Clinical safety invariants enforced here:
 *  1. A trial with no stated limit for an active narrowing filter is NEVER treated as eligible;
 *     it is classified as `"not-stated"` (excluded by default, or explicitly badged `"Not stated"`
 *     when the reader opts in to view unstated trials).
 *  2. A narrowing filter MUST NEVER hide a trial because its value on that dimension was withheld
 *     (either a held paper-quoted model value or a withheld/omitted registry passage). Those trials
 *     are retained as `"withheld"` and carry `withheldDims` so the UI badges them clearly.
 */
import { compactSearchId, expandQueryVariants, normalizeSearchText } from "./landingSearch";

export type TrialSpecIndexDimension =
  | "age"
  | "ecog"
  | "kps"
  | "renal"
  | "cardiac"
  | "hepatic"
  | "pulmonary"
  | "cns"
  | "operability"
  | "biomarker"
  | "stage"
  | "schedule";

export type PassageTopic = "schedule" | "cns" | "surgery" | "testing";

export type TrialSpecStatus = "no-spec" | "unlandable";

export type TrialSpecTier =
  | "Audited"
  | "Verbatim passage"
  | "Failed audit bar (2.87% P1) — research preview"
  | "No audited spec";

export type HeldPaperSpecValue = {
  path: string;
  value: unknown;
  quote: string;
  pmid?: string;
  pmcid?: string;
  sourceLabel: string;
  sourceUrl: string;
  grade: "OK" | "P2";
  tier: "held-paper-preview";
};

export type HeldPaperIndexPayload = {
  version: 1;
  generatedAt: string;
  totalValues: number;
  excludedP1Count: number;
  excludedUngradedCount: number;
  trialCount: number;
  byTrial: Record<string, HeldPaperSpecValue[]>;
};

export type TrialSpecIndexEntry = {
  id: string;
  nct?: string;
  pmid?: string;
  label: string;
  name: string;
  cancers: string[];
  phase?: string;
  status?: string;
  ak: string;
  gs: string;
  w: string;
  ss?: TrialSpecStatus;
  amin?: number;
  amax?: number;
  ecog?: number;
  kps?: number;
  crcl?: number;
  crclEx?: 1;
  lvef?: number;
  lvefEx?: 1;
  cp?: "A" | "B" | "C";
  ild?: "excluded" | "excluded-if-active" | "permitted";
  cns?: string;
  lepto?: "excluded" | "allowed";
  op?: "unresectable" | "operable-or-unresectable";
  st?: string[];
  bm?: [string, string][];
  pt?: PassageTopic[];
  wh?: TrialSpecIndexDimension[];
  cv: number;
  mv: number;
  hv?: number;
  hg?: 1;
  gatePath?: string;
  gateClaims?: number;
};

export type TrialSpecIndexPayload = {
  version: 1;
  generatedAt: string;
  totalTrialsInCorpus: number;
  releasableCount: number;
  noSpecCount: number;
  unlandableCount: number;
  heldPaperValueCount?: number;
  heldPaperTrialCount?: number;
  cancerLabels: Record<string, string>;
  entries: TrialSpecIndexEntry[];
};

export type CnsFilter = "" | "excluded" | "lepto-excluded" | "lepto-allowed" | "has-passage";
export type OperabilityFilter = "" | "unresectable" | "operable-or-unresectable" | "has-passage";
export type HepaticFilter = "" | "A" | "B";
export type PulmonaryFilter = "" | "excluded" | "excluded-if-active";

export type SpecStatusFilter = "" | "audited" | "no-spec";

export type TrialSpecsFilterState = {
  q: string;
  cancer: string;
  specStatus: SpecStatusFilter;
  age?: number;
  ecog?: number;
  crcl?: number;
  lvef?: number;
  cns: CnsFilter;
  hepatic: HepaticFilter;
  pulmonary: PulmonaryFilter;
  operability: OperabilityFilter;
  biomarker: string;
  authority: string;
  phase: string;
  status: string;
  passage: PassageTopic | "";
  hasGate: boolean;
  includeNotStated: boolean;
};

export type TrialMatchKind = "matched" | "withheld" | "not-stated" | "no-spec";

export type EvaluatedTrialEntry = {
  entry: TrialSpecIndexEntry;
  matchKind: TrialMatchKind;
  withheldDims: TrialSpecIndexDimension[];
  notStatedDims: TrialSpecIndexDimension[];
};

export type FacetBucket = { value: string; label: string; count: number };

export type TrialSpecsFilterResult = {
  items: EvaluatedTrialEntry[];
  matchedCount: number;
  withheldCount: number;
  notStatedShownCount: number;
  notStatedHiddenCount: number;
  noSpecShownCount: number;
  noSpecExcludedByFilterCount: number;
  hasNarrowingFilter: boolean;
  facets: {
    cancers: FacetBucket[];
    ecog: { value: number; count: number }[];
    crclThresholds: { value: number; count: number }[];
    lvefThresholds: { value: number; count: number }[];
    cns: FacetBucket[];
    hepatic: FacetBucket[];
    pulmonary: FacetBucket[];
    operability: FacetBucket[];
    biomarkers: FacetBucket[];
    authorities: FacetBucket[];
    phases: FacetBucket[];
    statuses: FacetBucket[];
    passages: FacetBucket[];
    gateCount: number;
  };
};

export const DIMENSION_LABELS: Record<TrialSpecIndexDimension, string> = {
  age: "Age",
  ecog: "ECOG",
  kps: "Karnofsky (KPS)",
  renal: "Kidney function (CrCl)",
  cardiac: "Heart function (LVEF)",
  hepatic: "Liver function (Child-Pugh)",
  pulmonary: "Lung (prior ILD)",
  cns: "Brain / CNS metastases",
  operability: "Operability",
  biomarker: "Biomarker",
  stage: "Stage",
  schedule: "Dosing schedule",
};

export const PASSAGE_TOPIC_LABELS: Record<PassageTopic, string> = {
  schedule: "Dosing schedule",
  cns: "Brain / CNS metastases",
  surgery: "Surgery / operability",
  testing: "Biomarker testing",
};

export const AUTHORITY_LABELS: Record<string, string> = {
  "randomized-protocol": "Randomized trial",
  "single-arm-protocol": "Single-arm trial",
  "observational-cohort": "Observational study",
};

export const STATUS_LABELS: Record<string, string> = {
  positive: "Positive",
  negative: "Negative",
  mixed: "Mixed",
  recruiting: "Recruiting",
  active: "Active",
  "active-not-recruiting": "Active, not recruiting",
  "active_not_recruiting": "Active, not recruiting",
  completed: "Completed",
  planned: "Planned",
  historic: "Historic",
  "not-yet-recruiting": "Not yet recruiting",
  "not_yet_recruiting": "Not yet recruiting",
  terminated: "Terminated",
  withdrawn: "Withdrawn",
  suspended: "Suspended",
  unknown: "Unknown status",
};

export function formatTrialPhase(phase: string): string {
  if (phase === "platform") return "Platform trial";
  if (phase === "observational") return "Observational";
  if (phase === "not-applicable") return "Not applicable";
  return `Phase ${phase}`;
}

export const TRIAL_SPEC_ONLY_PARAM_KEYS = [
  "cancer",
  "spec",
  "age",
  "ecog",
  "crcl",
  "lvef",
  "cns",
  "hepatic",
  "pulmonary",
  "operability",
  "biomarker",
  "authority",
  "passage",
  "gate",
  "unstated",
] as const;

export function trialSpecParamsToRecord(state: TrialSpecsFilterState): Record<string, string | undefined> {
  return {
    cancer: state.cancer || undefined,
    spec: state.specStatus || undefined,
    age: state.age !== undefined ? String(state.age) : undefined,
    ecog: state.ecog !== undefined ? String(state.ecog) : undefined,
    crcl: state.crcl !== undefined ? String(state.crcl) : undefined,
    lvef: state.lvef !== undefined ? String(state.lvef) : undefined,
    cns: state.cns || undefined,
    hepatic: state.hepatic || undefined,
    pulmonary: state.pulmonary || undefined,
    operability: state.operability || undefined,
    biomarker: state.biomarker.trim() || undefined,
    authority: state.authority || undefined,
    passage: state.passage || undefined,
    gate: state.hasGate ? "1" : undefined,
    unstated: state.includeNotStated ? "1" : undefined,
  };
}

/** True when any eligibility-limit or protocol-spec-only filter is active (beyond shared q/phase/status). */
export function hasProtocolSpecFilter(state: TrialSpecsFilterState): boolean {
  return (
    state.cancer !== "" ||
    state.specStatus !== "" ||
    state.age !== undefined ||
    state.ecog !== undefined ||
    state.crcl !== undefined ||
    state.lvef !== undefined ||
    state.cns !== "" ||
    state.hepatic !== "" ||
    state.pulmonary !== "" ||
    state.operability !== "" ||
    state.biomarker.trim() !== "" ||
    state.authority !== "" ||
    state.passage !== "" ||
    state.hasGate ||
    state.includeNotStated
  );
}

/** Count of active eligibility-limit filters (age, ECOG, organ function, CNS, operability, biomarkers). */
export function countActiveEligibilityFilters(state: TrialSpecsFilterState): number {
  return (
    (state.age !== undefined ? 1 : 0) +
    (state.ecog !== undefined ? 1 : 0) +
    (state.crcl !== undefined ? 1 : 0) +
    (state.lvef !== undefined ? 1 : 0) +
    (state.cns !== "" ? 1 : 0) +
    (state.hepatic !== "" ? 1 : 0) +
    (state.pulmonary !== "" ? 1 : 0) +
    (state.operability !== "" ? 1 : 0) +
    (state.biomarker.trim() !== "" ? 1 : 0)
  );
}

/** Count of active study design & registry passage filters. */
export function countActiveProtocolDesignFilters(state: TrialSpecsFilterState): number {
  return (state.authority !== "" ? 1 : 0) + (state.passage !== "" ? 1 : 0) + (state.hasGate ? 1 : 0);
}

/** Count of active protocol-spec-only filters (excluding q, phase, status which are counted separately). */
export function countActiveProtocolSpecOnlyFilters(state: TrialSpecsFilterState): number {
  return (
    (state.cancer !== "" ? 1 : 0) +
    (state.specStatus !== "" ? 1 : 0) +
    countActiveEligibilityFilters(state) +
    countActiveProtocolDesignFilters(state)
  );
}

function parseOptionalNumber(raw: string | null, min: number, max: number): number | undefined {
  if (!raw || !raw.trim()) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) return undefined;
  return n;
}

export function parseTrialSpecsParams(params: URLSearchParams): TrialSpecsFilterState {
  const cnsRaw = params.get("cns") ?? "";
  const cns: CnsFilter =
    cnsRaw === "excluded" || cnsRaw === "lepto-excluded" || cnsRaw === "lepto-allowed" || cnsRaw === "has-passage"
      ? cnsRaw
      : "";
  const hepaticRaw = params.get("hepatic") ?? "";
  const hepatic: HepaticFilter = hepaticRaw === "A" || hepaticRaw === "B" ? hepaticRaw : "";
  const pulmonaryRaw = params.get("pulmonary") ?? "";
  const pulmonary: PulmonaryFilter =
    pulmonaryRaw === "excluded" || pulmonaryRaw === "excluded-if-active" ? pulmonaryRaw : "";
  const opRaw = params.get("operability") ?? "";
  const operability: OperabilityFilter =
    opRaw === "unresectable" || opRaw === "operable-or-unresectable" || opRaw === "has-passage" ? opRaw : "";
  const passageRaw = params.get("passage") ?? "";
  const passage: PassageTopic | "" =
    passageRaw === "schedule" || passageRaw === "cns" || passageRaw === "surgery" || passageRaw === "testing"
      ? passageRaw
      : "";

  const specRaw = params.get("spec") ?? "";
  const specStatus: SpecStatusFilter = specRaw === "audited" || specRaw === "no-spec" ? specRaw : "";

  return {
    q: params.get("q") ?? "",
    cancer: params.get("cancer") ?? "",
    specStatus,
    age: parseOptionalNumber(params.get("age"), 0, 120),
    ecog: parseOptionalNumber(params.get("ecog"), 0, 4),
    crcl: parseOptionalNumber(params.get("crcl"), 1, 300),
    lvef: parseOptionalNumber(params.get("lvef"), 1, 100),
    cns,
    hepatic,
    pulmonary,
    operability,
    biomarker: params.get("biomarker") ?? "",
    authority: params.get("authority") ?? "",
    phase: params.get("phase") ?? "",
    status: params.get("status") ?? "",
    passage,
    hasGate: params.get("gate") === "1",
    includeNotStated: params.get("unstated") === "1",
  };
}

export function hasActiveNarrowingFilter(state: TrialSpecsFilterState): boolean {
  return (
    state.age !== undefined ||
    state.ecog !== undefined ||
    state.crcl !== undefined ||
    state.lvef !== undefined ||
    (state.cns !== "" && state.cns !== "has-passage") ||
    state.hepatic !== "" ||
    state.pulmonary !== "" ||
    (state.operability !== "" && state.operability !== "has-passage") ||
    state.biomarker.trim() !== ""
  );
}

export function countActiveTrialFilters(state: TrialSpecsFilterState): number {
  return (
    (state.q.trim() !== "" ? 1 : 0) +
    (state.cancer !== "" ? 1 : 0) +
    (state.specStatus !== "" ? 1 : 0) +
    (state.age !== undefined ? 1 : 0) +
    (state.ecog !== undefined ? 1 : 0) +
    (state.crcl !== undefined ? 1 : 0) +
    (state.lvef !== undefined ? 1 : 0) +
    (state.cns !== "" ? 1 : 0) +
    (state.hepatic !== "" ? 1 : 0) +
    (state.pulmonary !== "" ? 1 : 0) +
    (state.operability !== "" ? 1 : 0) +
    (state.biomarker.trim() !== "" ? 1 : 0) +
    (state.authority !== "" ? 1 : 0) +
    (state.phase !== "" ? 1 : 0) +
    (state.status !== "" ? 1 : 0) +
    (state.passage !== "" ? 1 : 0) +
    (state.hasGate ? 1 : 0)
  );
}

export function hasAnyTrialFilter(state: TrialSpecsFilterState): boolean {
  return countActiveTrialFilters(state) > 0;
}

type DimCheck = "pass" | "fail" | "withheld" | "not-stated";

function hasWithheld(entry: TrialSpecIndexEntry, dim: TrialSpecIndexDimension): boolean {
  return Boolean(entry.wh?.includes(dim));
}

function checkAge(entry: TrialSpecIndexEntry, age: number): DimCheck {
  if (entry.amin === undefined && entry.amax === undefined) {
    return hasWithheld(entry, "age") ? "withheld" : "not-stated";
  }
  if (entry.amin !== undefined && age < entry.amin) return "fail";
  if (entry.amax !== undefined && age > entry.amax) return "fail";
  return "pass";
}

function checkEcog(entry: TrialSpecIndexEntry, ecog: number): DimCheck {
  if (entry.ecog === undefined) {
    return hasWithheld(entry, "ecog") ? "withheld" : "not-stated";
  }
  return entry.ecog >= ecog ? "pass" : "fail";
}

function checkCrCl(entry: TrialSpecIndexEntry, crcl: number): DimCheck {
  if (entry.crcl === undefined) {
    return hasWithheld(entry, "renal") ? "withheld" : "not-stated";
  }
  const ok = entry.crclEx ? crcl > entry.crcl : crcl >= entry.crcl;
  return ok ? "pass" : "fail";
}

function checkLvef(entry: TrialSpecIndexEntry, lvef: number): DimCheck {
  if (entry.lvef === undefined) {
    return hasWithheld(entry, "cardiac") ? "withheld" : "not-stated";
  }
  const ok = entry.lvefEx ? lvef > entry.lvef : lvef >= entry.lvef;
  return ok ? "pass" : "fail";
}

function checkHepatic(entry: TrialSpecIndexEntry, cp: HepaticFilter): DimCheck {
  if (!cp) return "pass";
  if (!entry.cp) {
    return hasWithheld(entry, "hepatic") ? "withheld" : "not-stated";
  }
  if (cp === "A") return entry.cp === "A" || entry.cp === "B" || entry.cp === "C" ? "pass" : "fail";
  return entry.cp === "B" || entry.cp === "C" ? "pass" : "fail";
}

function checkPulmonary(entry: TrialSpecIndexEntry, ild: PulmonaryFilter): DimCheck {
  if (!ild) return "pass";
  if (!entry.ild) {
    return hasWithheld(entry, "pulmonary") ? "withheld" : "not-stated";
  }
  return entry.ild === ild ? "pass" : "fail";
}

function checkCns(entry: TrialSpecIndexEntry, cns: CnsFilter): DimCheck {
  if (!cns) return "pass";
  if (cns === "has-passage") {
    return entry.pt?.includes("cns") ? "pass" : "fail";
  }
  if (cns === "excluded") {
    if (entry.cns === "excluded") return "pass";
    if (hasWithheld(entry, "cns")) return "withheld";
    return entry.cns ? "fail" : "not-stated";
  }
  if (cns === "lepto-excluded") {
    if (entry.lepto === "excluded") return "pass";
    if (entry.lepto === "allowed") return "fail";
    return hasWithheld(entry, "cns") ? "withheld" : "not-stated";
  }
  if (cns === "lepto-allowed") {
    if (entry.lepto === "allowed") return "pass";
    if (entry.lepto === "excluded") return "fail";
    return hasWithheld(entry, "cns") ? "withheld" : "not-stated";
  }
  return "pass";
}

function checkOperability(entry: TrialSpecIndexEntry, op: OperabilityFilter): DimCheck {
  if (!op) return "pass";
  if (op === "has-passage") {
    return entry.pt?.includes("surgery") ? "pass" : "fail";
  }
  if (entry.op === op) return "pass";
  if (entry.op && entry.op !== op) return "fail";
  return hasWithheld(entry, "operability") ? "withheld" : "not-stated";
}

function checkBiomarker(entry: TrialSpecIndexEntry, biomarker: string): DimCheck {
  const needleNorm = normalizeSearchText(biomarker);
  const needleCompact = compactSearchId(biomarker);
  if (!needleNorm && !needleCompact) return "pass";
  if (
    entry.bm?.some(([marker]) => {
      const mNorm = normalizeSearchText(marker);
      if (needleNorm && mNorm.includes(needleNorm)) return true;
      return Boolean(needleCompact && compactSearchId(marker).includes(needleCompact));
    })
  ) {
    return "pass";
  }
  if (hasWithheld(entry, "biomarker")) return "withheld";
  return entry.bm?.length ? "fail" : "not-stated";
}

function trialQueryMatchScore(
  entry: TrialSpecIndexEntry,
  rawQuery: string,
  cancerLabels: Record<string, string>,
): number {
  const trimmed = rawQuery.trim();
  if (!trimmed) return 1;
  const variants = expandQueryVariants(trimmed);
  const qCompact = compactSearchId(trimmed);
  if (variants.length === 0 && !qCompact) return 1;

  const labelNorm = normalizeSearchText(entry.label);
  const labelCompact = compactSearchId(entry.label);
  const idCompact = compactSearchId(entry.id);
  const nctCompact = entry.nct ? compactSearchId(entry.nct) : "";
  const pmidCompact = entry.pmid ? compactSearchId(entry.pmid) : "";
  const nameNorm = normalizeSearchText(entry.name);

  // Direct identifier / exact trial acronym match (punctuation- and case-insensitive)
  if (qCompact.length >= 2) {
    if (
      idCompact === qCompact ||
      labelCompact === qCompact ||
      (nctCompact && nctCompact === qCompact) ||
      (pmidCompact && pmidCompact === qCompact)
    ) {
      return 1000;
    }
    if (
      qCompact.length >= 3 &&
      (labelCompact.startsWith(qCompact) || idCompact.startsWith(qCompact) || (nctCompact && nctCompact.startsWith(qCompact)))
    ) {
      return 850;
    }
  }

  const haystackNorm = normalizeSearchText(
    [
      entry.label,
      entry.name,
      entry.id,
      entry.nct ?? "",
      entry.pmid ?? "",
      ...entry.cancers.map(c => cancerLabels[c] ?? c),
      ...(entry.bm?.map(([m]) => m) ?? []),
      ...(entry.st ?? []),
    ].join(" "),
  );
  const haystackCompact = compactSearchId(haystackNorm);

  let best = 0;
  for (let vi = 0; vi < variants.length; vi++) {
    const vNorm = variants[vi]!;
    const vCompact = compactSearchId(vNorm);
    const penalty = vi === 0 ? 0 : 15;
    if (labelNorm === vNorm) {
      best = Math.max(best, 980 - penalty);
      continue;
    }
    if (labelNorm.includes(vNorm)) {
      best = Math.max(best, 800 - penalty);
      continue;
    }
    if (nameNorm.includes(vNorm)) {
      best = Math.max(best, 650 - penalty);
      continue;
    }
    if (vCompact.length >= 4 && haystackCompact.includes(vCompact)) {
      best = Math.max(best, 600 - penalty);
      continue;
    }
    const tokens = vNorm.split(" ").filter(Boolean);
    if (
      tokens.length > 0 &&
      tokens.every(tok => haystackNorm.includes(tok) || (tok.length >= 4 && haystackCompact.includes(tok)))
    ) {
      best = Math.max(best, 480 - penalty);
    }
  }
  return best;
}

function matchesMetadata(entry: TrialSpecIndexEntry, state: TrialSpecsFilterState, cancerLabels: Record<string, string>): boolean {
  if (state.specStatus === "audited" && entry.ss) return false;
  if (state.specStatus === "no-spec" && !entry.ss) return false;
  if (state.cancer && !entry.cancers.includes(state.cancer)) return false;
  if (state.authority && entry.ak !== state.authority) return false;
  if (state.phase && entry.phase !== state.phase) return false;
  if (state.status && entry.status !== state.status) return false;
  if (state.passage && !entry.pt?.includes(state.passage)) return false;
  if (state.hasGate && !entry.hg) return false;

  if (state.q.trim()) {
    return trialQueryMatchScore(entry, state.q, cancerLabels) > 0;
  }
  return true;
}

/**
 * Evaluate a single trial entry against all active filters.
 * Returns `null` if excluded; otherwise returns the entry with its `matchKind` (`matched`, `withheld`, or `not-stated`).
 */
export function evaluateTrialSpecEntry(
  entry: TrialSpecIndexEntry,
  state: TrialSpecsFilterState,
  cancerLabels: Record<string, string>,
): { evaluated: EvaluatedTrialEntry | null; hiddenNotStated: boolean; excludedNoSpec: boolean } {
  if (!matchesMetadata(entry, state, cancerLabels)) {
    return { evaluated: null, hiddenNotStated: false, excludedNoSpec: false };
  }

  // Trials without an audited spec NEVER match stated-limit narrowing filters (safety invariant).
  if (entry.ss) {
    if (hasActiveNarrowingFilter(state)) {
      return { evaluated: null, hiddenNotStated: false, excludedNoSpec: true };
    }
    return {
      evaluated: { entry, matchKind: "no-spec", withheldDims: [], notStatedDims: [] },
      hiddenNotStated: false,
      excludedNoSpec: false,
    };
  }

  const checks: [TrialSpecIndexDimension, DimCheck][] = [];
  if (state.age !== undefined) checks.push(["age", checkAge(entry, state.age)]);
  if (state.ecog !== undefined) checks.push(["ecog", checkEcog(entry, state.ecog)]);
  if (state.crcl !== undefined) checks.push(["renal", checkCrCl(entry, state.crcl)]);
  if (state.lvef !== undefined) checks.push(["cardiac", checkLvef(entry, state.lvef)]);
  if (state.cns) checks.push(["cns", checkCns(entry, state.cns)]);
  if (state.hepatic) checks.push(["hepatic", checkHepatic(entry, state.hepatic)]);
  if (state.pulmonary) checks.push(["pulmonary", checkPulmonary(entry, state.pulmonary)]);
  if (state.operability) checks.push(["operability", checkOperability(entry, state.operability)]);
  if (state.biomarker.trim()) checks.push(["biomarker", checkBiomarker(entry, state.biomarker)]);

  const withheldDims: TrialSpecIndexDimension[] = [];
  const notStatedDims: TrialSpecIndexDimension[] = [];

  for (const [dim, outcome] of checks) {
    if (outcome === "fail") {
      return { evaluated: null, hiddenNotStated: false, excludedNoSpec: false };
    }
    if (outcome === "withheld") withheldDims.push(dim);
    else if (outcome === "not-stated") notStatedDims.push(dim);
  }

  // If any active narrowing filter was not stated (and not withheld), only include when user opted in.
  if (notStatedDims.length > 0 && withheldDims.length === 0 && !state.includeNotStated) {
    return { evaluated: null, hiddenNotStated: true, excludedNoSpec: false };
  }
  if (notStatedDims.length > 0 && withheldDims.length > 0 && !state.includeNotStated) {
    // Still retain because at least one narrowing dimension was withheld — never hide a trial due to a withheld value.
    return {
      evaluated: { entry, matchKind: "withheld", withheldDims, notStatedDims },
      hiddenNotStated: false,
      excludedNoSpec: false,
    };
  }

  const matchKind: TrialMatchKind =
    withheldDims.length > 0 ? "withheld" : notStatedDims.length > 0 ? "not-stated" : "matched";

  return {
    evaluated: { entry, matchKind, withheldDims, notStatedDims },
    hiddenNotStated: false,
    excludedNoSpec: false,
  };
}

export function filterAndCountTrialSpecs(
  entries: TrialSpecIndexEntry[],
  state: TrialSpecsFilterState,
  cancerLabels: Record<string, string>,
): TrialSpecsFilterResult {
  const matched: EvaluatedTrialEntry[] = [];
  const withheld: EvaluatedTrialEntry[] = [];
  const notStated: EvaluatedTrialEntry[] = [];
  const noSpec: EvaluatedTrialEntry[] = [];
  let notStatedHiddenCount = 0;
  let noSpecExcludedByFilterCount = 0;

  // Compute facets across the metadata-filtered base (or full corpus when no metadata filters) so counts are intuitive.
  const cancerCounts = new Map<string, number>();
  const ecogCounts = new Map<number, number>();
  const crclThresholdCounts = new Map<number, number>([
    [30, 0],
    [40, 0],
    [50, 0],
    [60, 0],
  ]);
  const lvefThresholdCounts = new Map<number, number>([
    [40, 0],
    [45, 0],
    [50, 0],
  ]);
  const cnsCounts = new Map<string, number>();
  const hepaticCounts = new Map<string, number>();
  const pulmonaryCounts = new Map<string, number>();
  const operabilityCounts = new Map<string, number>();
  const biomarkerCounts = new Map<string, number>();
  const authorityCounts = new Map<string, number>();
  const phaseCounts = new Map<string, number>();
  const statusCounts = new Map<string, number>();
  const passageCounts = new Map<PassageTopic, number>();
  let gateCount = 0;

  for (const entry of entries) {
    const { evaluated, hiddenNotStated, excludedNoSpec } = evaluateTrialSpecEntry(entry, state, cancerLabels);
    if (excludedNoSpec) {
      noSpecExcludedByFilterCount++;
      continue;
    }
    if (hiddenNotStated) {
      notStatedHiddenCount++;
      continue;
    }
    if (!evaluated) continue;

    if (evaluated.matchKind === "matched") matched.push(evaluated);
    else if (evaluated.matchKind === "withheld") withheld.push(evaluated);
    else if (evaluated.matchKind === "no-spec") noSpec.push(evaluated);
    else notStated.push(evaluated);

    // Accumulate facet counts from surviving rows
    for (const c of entry.cancers) cancerCounts.set(c, (cancerCounts.get(c) ?? 0) + 1);
    if (entry.ecog !== undefined) ecogCounts.set(entry.ecog, (ecogCounts.get(entry.ecog) ?? 0) + 1);
    if (entry.crcl !== undefined) {
      for (const th of [30, 40, 50, 60]) {
        const ok = entry.crclEx ? th > entry.crcl : th >= entry.crcl;
        if (ok) crclThresholdCounts.set(th, (crclThresholdCounts.get(th) ?? 0) + 1);
      }
    }
    if (entry.lvef !== undefined) {
      for (const th of [40, 45, 50]) {
        const ok = entry.lvefEx ? th > entry.lvef : th >= entry.lvef;
        if (ok) lvefThresholdCounts.set(th, (lvefThresholdCounts.get(th) ?? 0) + 1);
      }
    }
    if (entry.cns === "excluded") cnsCounts.set("excluded", (cnsCounts.get("excluded") ?? 0) + 1);
    if (entry.lepto === "excluded") cnsCounts.set("lepto-excluded", (cnsCounts.get("lepto-excluded") ?? 0) + 1);
    if (entry.lepto === "allowed") cnsCounts.set("lepto-allowed", (cnsCounts.get("lepto-allowed") ?? 0) + 1);
    if (entry.pt?.includes("cns")) cnsCounts.set("has-passage", (cnsCounts.get("has-passage") ?? 0) + 1);

    if (entry.cp) hepaticCounts.set(entry.cp, (hepaticCounts.get(entry.cp) ?? 0) + 1);
    if (entry.ild) pulmonaryCounts.set(entry.ild, (pulmonaryCounts.get(entry.ild) ?? 0) + 1);
    if (entry.op) operabilityCounts.set(entry.op, (operabilityCounts.get(entry.op) ?? 0) + 1);
    if (entry.pt?.includes("surgery")) {
      operabilityCounts.set("has-passage", (operabilityCounts.get("has-passage") ?? 0) + 1);
    }
    if (entry.bm) {
      const seenMarkers = new Set<string>();
      for (const [m] of entry.bm) {
        if (!seenMarkers.has(m)) {
          seenMarkers.add(m);
          biomarkerCounts.set(m, (biomarkerCounts.get(m) ?? 0) + 1);
        }
      }
    }
    if (entry.ak) authorityCounts.set(entry.ak, (authorityCounts.get(entry.ak) ?? 0) + 1);
    if (entry.phase) phaseCounts.set(entry.phase, (phaseCounts.get(entry.phase) ?? 0) + 1);
    if (entry.status) statusCounts.set(entry.status, (statusCounts.get(entry.status) ?? 0) + 1);
    if (entry.pt) {
      for (const topic of entry.pt) passageCounts.set(topic, (passageCounts.get(topic) ?? 0) + 1);
    }
    if (entry.hg) gateCount++;
  }

  const sortBuckets = (m: Map<string, number>, labelFn: (k: string) => string, limit = 60): FacetBucket[] =>
    [...m.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, limit)
      .map(([value, count]) => ({ value, label: labelFn(value), count }));

  const sortByQueryRelevance = (bucket: EvaluatedTrialEntry[]) => {
    if (!state.q.trim() || bucket.length <= 1) return bucket;
    return bucket
      .map((item, idx) => ({ item, idx, score: trialQueryMatchScore(item.entry, state.q, cancerLabels) }))
      .sort((a, b) => b.score - a.score || a.idx - b.idx)
      .map(x => x.item);
  };

  return {
    items: [
      ...sortByQueryRelevance(matched),
      ...sortByQueryRelevance(withheld),
      ...sortByQueryRelevance(notStated),
      ...sortByQueryRelevance(noSpec),
    ],
    matchedCount: matched.length,
    withheldCount: withheld.length,
    notStatedShownCount: notStated.length,
    notStatedHiddenCount,
    noSpecShownCount: noSpec.length,
    noSpecExcludedByFilterCount,
    hasNarrowingFilter: hasActiveNarrowingFilter(state),
    facets: {
      cancers: sortBuckets(cancerCounts, k => cancerLabels[k] ?? k, 120),
      ecog: [0, 1, 2, 3, 4].map(v => ({ value: v, count: ecogCounts.get(v) ?? 0 })).filter(x => x.count > 0),
      crclThresholds: [30, 40, 50, 60].map(v => ({ value: v, count: crclThresholdCounts.get(v) ?? 0 })),
      lvefThresholds: [40, 45, 50].map(v => ({ value: v, count: lvefThresholdCounts.get(v) ?? 0 })),
      cns: [
        { value: "excluded", label: "Brain / CNS metastases excluded", count: cnsCounts.get("excluded") ?? 0 },
        { value: "lepto-excluded", label: "Leptomeningeal disease excluded", count: cnsCounts.get("lepto-excluded") ?? 0 },
        { value: "lepto-allowed", label: "Leptomeningeal disease allowed", count: cnsCounts.get("lepto-allowed") ?? 0 },
        { value: "has-passage", label: "Has conditional CNS registry passage", count: cnsCounts.get("has-passage") ?? 0 },
      ].filter(x => x.count > 0),
      hepatic: [
        { value: "A", label: "Child-Pugh A", count: hepaticCounts.get("A") ?? 0 },
        { value: "B", label: "Child-Pugh B", count: hepaticCounts.get("B") ?? 0 },
      ].filter(x => x.count > 0),
      pulmonary: [
        { value: "excluded", label: "Prior ILD / pneumonitis excluded", count: pulmonaryCounts.get("excluded") ?? 0 },
        {
          value: "excluded-if-active",
          label: "Active ILD / pneumonitis excluded",
          count: pulmonaryCounts.get("excluded-if-active") ?? 0,
        },
      ].filter(x => x.count > 0),
      operability: [
        { value: "unresectable", label: "Unresectable", count: operabilityCounts.get("unresectable") ?? 0 },
        {
          value: "operable-or-unresectable",
          label: "Operable or unresectable",
          count: operabilityCounts.get("operable-or-unresectable") ?? 0,
        },
        { value: "has-passage", label: "Has surgery registry passage", count: operabilityCounts.get("has-passage") ?? 0 },
      ].filter(x => x.count > 0),
      biomarkers: sortBuckets(biomarkerCounts, k => k, 40),
      authorities: sortBuckets(authorityCounts, k => AUTHORITY_LABELS[k] ?? k, 10),
      phases: sortBuckets(phaseCounts, k => formatTrialPhase(k), 12),
      statuses: sortBuckets(statusCounts, k => STATUS_LABELS[k] ?? k, 12),
      passages: (["schedule", "cns", "surgery", "testing"] as PassageTopic[])
        .map(t => ({ value: t, label: PASSAGE_TOPIC_LABELS[t], count: passageCounts.get(t) ?? 0 }))
        .filter(x => x.count > 0),
      gateCount,
    },
  };
}

/** Human-readable stated age range or explicit "Not stated". */
export function formatStatedAge(entry: TrialSpecIndexEntry): string {
  if (entry.amin !== undefined && entry.amax !== undefined) return `${entry.amin}–${entry.amax} yr`;
  if (entry.amin !== undefined) return `≥ ${entry.amin} yr (max not stated)`;
  if (entry.amax !== undefined) return `≤ ${entry.amax} yr (min not stated)`;
  return "Not stated";
}

export function formatStatedEcog(entry: TrialSpecIndexEntry): string {
  return entry.ecog !== undefined ? `≤ ${entry.ecog}` : "Not stated";
}

export function formatStatedCrCl(entry: TrialSpecIndexEntry): string {
  if (entry.crcl === undefined) return "Not stated";
  return `${entry.crclEx ? ">" : "≥"} ${entry.crcl} mL/min`;
}

export function formatStatedLvef(entry: TrialSpecIndexEntry): string {
  if (entry.lvef === undefined) return "Not stated";
  return `${entry.lvefEx ? ">" : "≥"} ${entry.lvef}%`;
}

export function formatStatedCns(entry: TrialSpecIndexEntry): string {
  const parts: string[] = [];
  if (entry.cns === "excluded") parts.push("Brain/CNS excluded");
  if (entry.lepto === "excluded") parts.push("Leptomeningeal excluded");
  else if (entry.lepto === "allowed") parts.push("Leptomeningeal allowed");
  if (entry.pt?.includes("cns")) parts.push("See CNS registry passage");
  if (!parts.length && entry.wh?.includes("cns")) return "Withheld — check registry";
  return parts.length ? parts.join(" · ") : "Not stated";
}

export function formatStatedOperability(entry: TrialSpecIndexEntry): string {
  if (entry.op === "unresectable") return "Unresectable";
  if (entry.op === "operable-or-unresectable") return "Operable or unresectable";
  if (entry.pt?.includes("surgery")) return "See surgery registry passage";
  if (entry.wh?.includes("operability")) return "Withheld — check registry";
  return "Not stated";
}


/** Pre-filled public feedback link for a single trial-spec value, passage, or missing spec. */
export function buildTrialSpecFeedbackUrl(opts: {
  trialId: string;
  studyLabel?: string;
  nctId?: string | null;
  path: string;
  tier: TrialSpecTier;
  value?: string;
  quote?: string;
}): string {
  const title = `[Trial spec feedback] ${opts.studyLabel || opts.trialId} · ${opts.path}`;
  const lines = [
    `Trial ID: \`${opts.trialId}\``,
    opts.nctId ? `NCT ID: ${opts.nctId}` : null,
    `Field / path: \`${opts.path}\``,
    `Trust tier: ${opts.tier}`,
    opts.value ? `Displayed value: ${opts.value.slice(0, 300)}` : null,
    opts.quote ? `Source quote: "${opts.quote.slice(0, 300)}"` : null,
    "",
    "What looks wrong or missing?",
    "- ",
  ].filter((l): l is string => l !== null);
  const qs = new URLSearchParams({
    title,
    body: lines.join("\n"),
    labels: "trial-spec-feedback",
  });
  return `https://github.com/jasonLaster/OnCo/issues/new?${qs.toString()}`;
}

/** Compact readable formatter for held paper-quoted preview values (display only). */
export function formatHeldPaperValue(value: unknown): string {
  if (value === null || value === undefined) return "Not stated";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(v => formatHeldPaperValue(v)).join(", ");
  }
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => `${k}: ${formatHeldPaperValue(v)}`)
      .join(" · ");
  }
  return String(value);
}
