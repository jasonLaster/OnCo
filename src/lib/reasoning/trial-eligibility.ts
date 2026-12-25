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
  canonicalFinding,
  canonicalTreatment,
  expandChartTreatmentAgents,
  normalizeNumberKey,
} from "./canonical-vocab";
import {
  evaluateAtom,
  evaluateRule,
  hasNegatedUnless,
  loadRules,
  lookupPatientFact,
  lookupPatientFactQuote,
  type Atom,
  type Criterion,
  type Fact,
  type Patient,
  type Reach,
  type Rule,
  type Source,
  type Trust,
  type Verdict,
} from "./criterion";
import { entailedFindings } from "./dimension-findings";
import { drugClassesOf, type PriorLine } from "./intervention";
import { closestDcisRadialMargin, isCloser, isUnder, marginInMm, marginText, type Bounds } from "./margin-clearance";
import { cancerRelation, normalizeSituation, type AtomicValues, type DimensionGap, type Situation } from "./situation";

export type ChartFact = {
  id?: string;
  kind: "dimension" | "number" | "window" | "treatment" | "text" | "finding";
  status: "live" | "unresolved" | "replaced";
  dimension?: string;
  values?: string[];
  finding?: string;
  quantity?: string;
  value?: number | string | null;
  unit?: string | null;
  from?: string;
  to?: string;
  qualifier?: string;
  agent?: string;
  setting?: string;
  statusTreatment?: string;
  count?: { value?: number; unit?: string };
  outcome?: string;
  schemaGap?: string;
  quote?: string;
  note?: string;
  dateOrTiming?: string;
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
  /** Verbatim chart quote(s) backing the patient facts that triggered this caveat, when available. */
  chartQuotes?: string[];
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

const HCC_GI_BLEED_WITHIN_12_MONTHS = new Set([
  "within-28-days",
  "over-28-days-to-six-months",
  "over-six-to-twelve-months",
]);

const HCC_VARICES_HIGH_RISK_OR_RECENT = new Set([
  "recent-variceal-bleed",
  "untreated-high-risk",
]);

const IMBRAVE150_VARICES_FINDING =
  "untreated-or-incompletely-treated-esophageal-and-or-gastric-varices-with-bleeding-or-high-risk-for-bleeding";

const INVESTIGATIONAL_AGENT_RE = /\b(?:investigational|experimental|placebo|blinded|study drug|clinical trial)\b/i;

/**
 * Verified registry CNS metastasis rules split from the legacy combined `keynote-024-189` trial entity:
 * - KEYNOTE-024 (NCT02142738) excludes "untreated" CNS metastases and/or carcinomatous meningitis.
 * - KEYNOTE-189 (NCT02578680) excludes "known active" CNS metastases and/or carcinomatous meningitis.
 */
export const KEYNOTE_024_CNS_RULE: Rule = {
  id: "keynote-024-reg-19",
  subject: { kind: "trial", id: "keynote-024" },
  statedAs: "excluded",
  criterion: {
    not: {
      any: [
        { atom: "finding", finding: "untreated-cns-metastases", values: ["yes"] },
        { atom: "finding", finding: "carcinomatous-meningitis", values: ["yes"] },
      ],
    },
  },
  reach: { kind: "all" },
  source: {
    kind: "registry",
    ref: "NCT02142738",
    path: "waves/wave01/in/keynote-024-189.json",
    quote: "* Has untreated central nervous system (CNS) metastases and/or carcinomatous meningitis",
    quoteSha256: "18c9a82dc2ddf6a7c92712b4ef165ae90f2d8172a8d76b19c609c8e76da2727a",
  },
  trust: "checked",
  lost: [],
};

export const KEYNOTE_189_CNS_RULE: Rule = {
  id: "keynote-189-reg-20",
  subject: { kind: "trial", id: "keynote-189" },
  statedAs: "excluded",
  criterion: {
    not: {
      any: [
        { atom: "finding", finding: "known-active-cns-metastases", values: ["yes"] },
        { atom: "finding", finding: "carcinomatous-meningitis", values: ["yes"] },
      ],
    },
  },
  reach: { kind: "all" },
  source: {
    kind: "registry",
    ref: "NCT02578680",
    path: "clinicaltrials.gov/v2/studies/NCT02578680",
    quote: "* Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis.",
    quoteSha256: "d8e58ec7eb8a8ee60e6875d1b6704655f6eb60b7ce4df5a81a9284f6ea8e30cd",
  },
  trust: "checked",
  lost: [],
};

export const DCIS_WBI_MARGIN_RULE: Rule = {
  id: "sso-astro-asco-dcis-margin-2mm",
  subject: { kind: "option-limit", id: "whole-breast" },
  statedAs: "required",
  criterion: {
    atom: "number",
    quantity: "marginClearanceMm",
    unit: "mm",
    min: 2,
  },
  reach: { kind: "all" },
  source: {
    kind: "paper",
    ref: "PMC5477830",
    path: "src/data/reasoning/protocol-specs-pilot.ts",
    quote:
      "The use of a 2 mm margin as the standard for an adequate margin in DCIS treated with WBRT is associated with low rates of IBTR and has the potential to decrease re-excision rates, improve cosmetic outcome, and decrease health care costs.",
    quoteSha256: "db5b72201f2723b94786f2dfdedf7b8995a0709c15661e11003e9f71bc328cfa",
  },
  trust: "checked",
  lost: [],
};

function isSimpleAphinityNodeNegCriterion(criterion: Rule["criterion"]): boolean {
  return (
    "not" in criterion &&
    "atom" in criterion.not &&
    criterion.not.atom === "dimension" &&
    criterion.not.dimension === "axillaryNodes" &&
    criterion.not.values.length === 1 &&
    criterion.not.values[0] === "none"
  );
}

/**
 * Registry rules on the legacy combined `keynote-024-189` entity that come from
 * KEYNOTE-024 (NCT02142738) and do not apply to KEYNOTE-189 (NCT02578680), which
 * enrolled any PD-L1 level:
 * - `keynote-024-189-reg-7`: newly obtained tumor tissue biopsy requirement (NCT02142738)
 * - `keynote-024-189-reg-8`: PD-L1 strong expressing tumor (TPS >= 50%) requirement
 * - `keynote-024-189-reg-14`: central-lab PD-L1 evaluability exclusion (NCT02142738)
 */
const KEYNOTE_024_ONLY_RULE_IDS = new Set([
  "keynote-024-189-reg-7",
  "keynote-024-189-reg-8",
  "keynote-024-189-reg-14",
]);

/**
 * Rewrite `not{unless{X, except Y}}` to `unless{rule: {not: X}, except: Y}` so an
 * exclusion's permitted exception is never inverted into a second exclusion.
 */
function normalizeNegatedUnless(c: Criterion): Criterion {
  if ("atom" in c) return c;
  if ("not" in c) {
    if ("unless" in c.not) {
      return {
        unless: {
          rule: normalizeNegatedUnless({ not: c.not.unless.rule }),
          except: normalizeNegatedUnless(c.not.unless.except),
        },
      };
    }
    const inner = normalizeNegatedUnless(c.not);
    return inner === c.not ? c : { not: inner };
  }
  if ("unless" in c) {
    const rule = normalizeNegatedUnless(c.unless.rule);
    const except = normalizeNegatedUnless(c.unless.except);
    return rule === c.unless.rule && except === c.unless.except ? c : { unless: { rule, except } };
  }
  if ("all" in c) {
    const next = c.all.map(normalizeNegatedUnless);
    return next.every((n, i) => n === c.all[i]) ? c : { all: next };
  }
  const next = c.any.map(normalizeNegatedUnless);
  return next.every((n, i) => n === c.any[i]) ? c : { any: next };
}

/**
 * Normalize legacy persisted trial rules whose corpus encoding conflated distinct trials,
 * clinical time points, or negated-unless polarity:
 * 1. Split combined `keynote-024-189-reg-19` into separate verified KEYNOTE-024 (NCT02142738,
 *    "untreated") and KEYNOTE-189 (NCT02578680, "known active") rules, and scope
 *    KEYNOTE-024-only PD-L1/tissue rules (`reg-7`, `reg-8`, `reg-14`) to `keynote-024`.
 * 2. Guard APHINITY `aphinity-reg-12` ("* Any node-negative tumor", NCT01358877, primary-surgery
 *    adjuvant trial) so post-neoadjuvant `ypN0` (after neoadjuvant therapy for baseline cN1/cN2-3
 *    disease) does not trigger a false node-negative-at-diagnosis caveat, while still catching
 *    primary-surgery node-negative tumors and baseline `cN0` disease.
 * 3. Normalize TheraP `therap-reg-17` (NCT03392428: FDG-positive sites with minimal PSMA
 *    expression) so audited FDG/PSMA-discordant disease findings trigger a checked caveat instead
 *    of staying unknown on its unparsed text sub-atoms.
 * 4. Re-encode `not{unless{X, except Y}}` exclusions as `unless{rule: {not: X}, except: Y}`.
 */
export function normalizeTrialRule(rule: Rule): Rule[] {
  if (
    rule.id === "keynote-024-189-reg-19" &&
    rule.subject.kind === "trial" &&
    rule.subject.id === "keynote-024-189" &&
    rule.trust === "checked" &&
    !rule.lost.length
  ) {
    return [KEYNOTE_024_CNS_RULE, KEYNOTE_189_CNS_RULE];
  }
  if (
    rule.subject.kind === "trial" &&
    rule.subject.id === "keynote-024-189" &&
    KEYNOTE_024_ONLY_RULE_IDS.has(rule.id)
  ) {
    return [{ ...rule, subject: { kind: "trial", id: "keynote-024" } }];
  }
  if (
    rule.id === "therap-reg-17" &&
    rule.subject.kind === "trial" &&
    rule.subject.id === "therap" &&
    rule.trust === "checked" &&
    !rule.lost.length &&
    "not" in rule.criterion
  ) {
    return [
      {
        ...rule,
        criterion: {
          not: {
            any: [
              rule.criterion.not,
              { atom: "finding", finding: "fdg-psma-discordant-disease", values: ["yes"] },
            ],
          },
        },
      },
    ];
  }
  if (
    rule.id === "aphinity-reg-12" &&
    rule.subject.kind === "trial" &&
    rule.subject.id === "aphinity" &&
    isSimpleAphinityNodeNegCriterion(rule.criterion)
  ) {
    return [
      {
        ...rule,
        criterion: {
          not: {
            any: [
              {
                all: [
                  { atom: "dimension", dimension: "axillaryNodes", values: ["none"] },
                  { not: { atom: "dimension", dimension: "phase", values: ["post-neoadjuvant"] } },
                ],
              },
              { atom: "dimension", dimension: "baselineNodalStatus", values: ["cN0"] },
            ],
          },
        },
      },
    ];
  }
  if (hasNegatedUnless(rule.criterion)) {
    return [{ ...rule, criterion: normalizeNegatedUnless(rule.criterion) }];
  }
  return [rule];
}

/**
 * Resolve the trial rule key(s) for a cohort chain whose owning trial entity may combine two
 * distinct trials (e.g., `keynote-024-189` owns both `keynote-024-itt` and `keynote-189-itt`).
 * Keeps the legacy `keynote-024-189` key for shared unsplit rules (e.g., ECOG 0-1) alongside
 * the cohort's specific subtrial key (`keynote-024` or `keynote-189`).
 */
export function resolveCohortTrialIds(cohortIds: readonly string[], trialId: string): string[] {
  if (trialId !== "keynote-024-189") return [trialId];
  const out = new Set<string>([trialId]);
  for (const cid of cohortIds) {
    const lc = cid.toLowerCase();
    if (lc === "keynote-024-itt" || /^keynote-?024\b/.test(lc)) out.add("keynote-024");
    if (lc === "keynote-189-itt" || /^keynote-?189\b/.test(lc) || /\bkn189\b/.test(lc)) out.add("keynote-189");
  }
  return [...out];
}

function isRccCancer(cancer: string, cancerParents?: ReadonlyMap<string, string>): boolean {
  const rel = cancerRelation("rcc", cancer, cancerParents);
  return rel === "match" || rel === "narrower";
}

function isNonInvestigationalSystemicTreatment(rawAgent: string, expandedAgents: readonly string[]): boolean {
  return expandedAgents.includes("systemic-anticancer-therapy") && !INVESTIGATIONAL_AGENT_RE.test(rawAgent);
}

const CONTEXT_ATOM_KEYS: Readonly<Record<string, readonly [string, string]>> = {
  ageYears: ["ageYears", "years"],
  ecogScore: ["ecogScore", "score"],
  creatinineClearanceMlMin: ["crcl", "mL/min"],
  lvefPercent: ["lvef", "%"],
  karnofsky: ["karnofsky", "%"],
  pdl1Tps: ["pdl1Tps", "%"],
};

/**
 * Audited structured `schemaGap` identifiers on live chart records that correspond to
 * explicit clinical findings outside `situation/dimensions.ts`. Arbitrary free-text notes
 * without an audited structured gap identifier are never promoted into findings.
 */
const AUDITED_SCHEMA_GAP_FINDINGS: Readonly<Record<string, readonly { finding: string; values: string[] }[]>> = {
  // An earlier CT showed ground-glass opacities and the follow-up report is missing, so interstitial lung disease is
  // neither confirmed nor ruled out. That is the wording of DESTINY-Breast03's checked exclusion, and only of that part:
  // it does not state a history of the disease, current disease, or steroid treatment.
  "unresolved-prior-chest-ct-ggo-for-ild-risk": [
    { finding: "suspected-ild-pneumonitis-not-ruled-out-by-screening-imaging", values: ["yes"] },
  ],
  "atrial-fibrillation-comorbidity-for-btki": [{ finding: "atrial-fibrillation", values: ["yes"] }],
  "hcc-portal-vein-thrombosis-vp4": [
    { finding: "main-portal-branch-portal-vein-invasion-vp4", values: ["yes"] },
    { finding: "main-portal-vein-tumor-thrombosis", values: ["yes"] },
  ],
  "fdg-psma-discordant-lesion": [
    { finding: "fdg-positive-sites-of-disease", values: ["yes"] },
    { finding: "fdg-psma-discordant-disease", values: ["yes"] },
  ],
};

/** The quotation always belongs to the value kept: a new value replaces both, and a repeat keeps the first quotation. */
function recordFact(
  facts: Record<string, Fact | undefined>,
  factQuotes: Record<string, string>,
  key: string,
  fact: Fact,
  quote?: string,
) {
  const held = facts[key];
  if (held && factQuotes[key] && JSON.stringify(held) === JSON.stringify(fact)) return;
  facts[key] = fact;
  if (quote) factQuotes[key] = quote;
  else delete factQuotes[key];
}

/**
 * Project a clinical `Situation` (and optional extra checked `Patient` facts, measured `atoms`,
 * and `priorLines`) into a `Patient` fact map suitable for `evaluateRule` / `evaluateDoubtAppliesWhen`.
 */
export function situationToPatient(
  situation: Situation,
  cancerParents?: ReadonlyMap<string, string>,
  extraFacts?: Patient,
  contextAtoms?: AtomicValues,
  priorLines?: readonly PriorLine[],
): Patient {
  const norm = normalizeSituation(situation, cancerParents);
  const facts: Record<string, Fact | undefined> = {};
  const factQuotes: Record<string, string> = {};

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

  // Bridge ageBand to numeric ageYears bounds; explicit contextAtoms.ageYears below overrides this with an exact point.
  if (norm.ageBand?.length === 1) {
    if (norm.ageBand[0] === "70-or-older") {
      facts[JSON.stringify(["ageYears", "years"])] = { min: 70 };
    } else if (norm.ageBand[0] === "under-70") {
      facts[JSON.stringify(["ageYears", "years"])] = { max: 69 };
    }
  }

  // Exact treatment projections from situation dimensions.
  if (norm.neoadjuvantPlatinum?.length === 1) {
    const platKey = JSON.stringify([canonicalTreatment("platinum"), ["neoadjuvant", "prior"], undefined, undefined, undefined, undefined]);
    if (norm.neoadjuvantPlatinum[0] === "given") {
      facts[platKey] = { values: ["yes"] };
    } else if (norm.neoadjuvantPlatinum[0] === "not-given") {
      facts[platKey] = { values: ["no"] };
    }
  }

  if (norm.concurrentSystemicRt?.length === 1 && norm.concurrentSystemicRt[0] !== "none") {
    const agent = canonicalTreatment(norm.concurrentSystemicRt[0]);
    facts[JSON.stringify([agent, ["concurrent"], undefined, undefined, undefined, undefined])] = { values: ["yes"] };
    facts[JSON.stringify([canonicalTreatment("radiotherapy"), ["concurrent"], undefined, undefined, undefined, undefined])] = { values: ["yes"] };
  }

  if (norm.cyp3a4Comedication?.length === 1 && norm.cyp3a4Comedication[0] === "strong-inducer") {
    facts[JSON.stringify([canonicalTreatment("strong or moderate cyp3a4 inducers"), ["concurrent"], undefined, undefined, undefined, undefined])] = {
      values: ["yes"],
    };
  }

  // Post-neoadjuvant `residualNodes` (ypN0 / ypN+) is intentionally NOT mapped to primary-surgery
  // `axillaryNodes`: a tumor that was node-positive at diagnosis (e.g. cN1) and cleared to ypN0
  // after neoadjuvant therapy is not a node-negative tumor at diagnosis.

  // Clinically exact situation-dimension -> finding/number bridges (never merging treated vs untreated
  // or active vs stable CNS metastases).
  if (norm.cnsMetastasisStatus?.length === 1) {
    const status = norm.cnsMetastasisStatus[0];
    if (status === "active-untreated") {
      facts["finding:" + canonicalFinding("untreated-cns-metastases")] = { values: ["yes"] };
      facts["finding:" + canonicalFinding("known-active-cns-metastases")] = { values: ["yes"] };
      facts["finding:" + canonicalFinding("untreated-brain-metastases")] = { values: ["yes"] };
      facts["finding:" + canonicalFinding("brain-metastases")] = { values: ["yes"] };
      facts["finding:" + canonicalFinding("cns-metastases")] = { values: ["yes"] };
    } else if (status === "active-progressing") {
      facts["finding:" + canonicalFinding("known-active-cns-metastases")] = { values: ["yes"] };
      facts["finding:" + canonicalFinding("brain-metastases")] = { values: ["yes"] };
      facts["finding:" + canonicalFinding("cns-metastases")] = { values: ["yes"] };
    } else if (status === "leptomeningeal") {
      facts["finding:" + canonicalFinding("carcinomatous-meningitis")] = { values: ["yes"] };
      facts["finding:" + canonicalFinding("cns-metastases")] = { values: ["yes"] };
    } else if (status === "none") {
      facts["finding:" + canonicalFinding("untreated-cns-metastases")] = { values: ["no"] };
      facts["finding:" + canonicalFinding("known-active-cns-metastases")] = { values: ["no"] };
      facts["finding:" + canonicalFinding("carcinomatous-meningitis")] = { values: ["no"] };
      facts["finding:" + canonicalFinding("untreated-brain-metastases")] = { values: ["no"] };
      facts["finding:" + canonicalFinding("brain-metastases")] = { values: ["no"] };
      facts["finding:" + canonicalFinding("cns-metastases")] = { values: ["no"] };
    } else if (status === "stable-treated") {
      facts["finding:" + canonicalFinding("untreated-cns-metastases")] = { values: ["no"] };
      facts["finding:" + canonicalFinding("known-active-cns-metastases")] = { values: ["no"] };
      facts["finding:" + canonicalFinding("untreated-brain-metastases")] = { values: ["no"] };
      facts["finding:" + canonicalFinding("brain-metastases")] = { values: ["yes"] };
      facts["finding:" + canonicalFinding("cns-metastases")] = { values: ["yes"] };
    }
  }

  // The same safety fact in the other words checked rules use for it. Never overrides an exact bridge above.
  for (const finding of entailedFindings(norm)) facts["finding:" + canonicalFinding(finding)] ??= { values: ["yes"] };

  if (norm.hccGiBleeding?.length) {
    if (norm.hccGiBleeding.every(v => HCC_GI_BLEED_WITHIN_12_MONTHS.has(v))) {
      facts["finding:" + canonicalFinding("gi-bleed-within-12-months")] = { values: ["yes"] };
    } else if (norm.hccGiBleeding.every(v => v === "none-within-year")) {
      facts["finding:" + canonicalFinding("gi-bleed-within-12-months")] = { values: ["no"] };
    }
  }

  if (norm.hccVarices?.length) {
    if (norm.hccVarices.every(v => HCC_VARICES_HIGH_RISK_OR_RECENT.has(v))) {
      facts["finding:" + canonicalFinding(IMBRAVE150_VARICES_FINDING)] = { values: ["yes"] };
    } else if (norm.hccVarices.every(v => v === "screened-and-managed")) {
      facts["finding:" + canonicalFinding(IMBRAVE150_VARICES_FINDING)] = { values: ["no"] };
    }
  } else if (norm.varicesBleedingRisk?.length === 1) {
    if (norm.varicesBleedingRisk[0] === "untreated-high-risk-or-recent-bleed") {
      facts["finding:" + canonicalFinding(IMBRAVE150_VARICES_FINDING)] = { values: ["yes"] };
    } else if (norm.varicesBleedingRisk[0] === "screened-and-managed") {
      facts["finding:" + canonicalFinding(IMBRAVE150_VARICES_FINDING)] = { values: ["no"] };
    }
  }

  if (norm.childPugh?.length === 1) {
    const cp = norm.childPugh[0];
    if (cp === "a") {
      facts[JSON.stringify(["childPughScore", "score"])] = { min: 5, max: 6 };
      facts["finding:" + canonicalFinding("child-pugh-score-a")] = { values: ["yes"] };
    } else if (cp === "b7") {
      facts[JSON.stringify(["childPughScore", "score"])] = { min: 7, max: 7 };
      facts["finding:" + canonicalFinding("child-pugh-score-a")] = { values: ["no"] };
    } else if (cp === "b8-9") {
      facts[JSON.stringify(["childPughScore", "score"])] = { min: 8, max: 9 };
      facts["finding:" + canonicalFinding("child-pugh-score-a")] = { values: ["no"] };
    } else if (cp === "c") {
      facts[JSON.stringify(["childPughScore", "score"])] = { min: 10, max: 15 };
      facts["finding:" + canonicalFinding("child-pugh-score-a")] = { values: ["no"] };
    }
  }

  if (norm.cllTp53Status?.length === 1 && norm.cllTp53Status[0] === "intact") {
    facts["finding:" + canonicalFinding("del-17p-detected")] = { values: ["no"] };
    facts["finding:" + canonicalFinding("tp53-mutation-detected")] = { values: ["no"] };
  }

  if (contextAtoms) {
    for (const [qty, val] of Object.entries(contextAtoms)) {
      if (typeof val !== "number" || !Number.isFinite(val)) continue;
      const mapped = CONTEXT_ATOM_KEYS[qty];
      if (!mapped) continue;
      const point: Fact = { min: val, max: val };
      facts[JSON.stringify(mapped)] = point;
      facts[JSON.stringify(normalizeNumberKey(mapped[0], mapped[1]))] = point;
    }
  }

  if (priorLines?.length) {
    const inRcc = isRccCancer(norm.cancer, cancerParents);
    for (const line of priorLines) {
      const agents = new Set<string>();
      if (line.drug) {
        const expanded = expandChartTreatmentAgents(line.drug);
        for (const a of expanded) agents.add(a);
        for (const cls of drugClassesOf(line.drug)) agents.add(canonicalTreatment(cls));
        if (inRcc && isNonInvestigationalSystemicTreatment(line.drug, expanded)) {
          agents.add("non-investigational-systemic-anticancer-therapy-for-rcc");
          agents.add("systemic-therapy-for-rcc");
        }
      }
      if (line.drugClass) {
        agents.add(canonicalTreatment(line.drugClass));
      }
      for (const agent of agents) {
        const key = JSON.stringify([agent, ["prior"], undefined, undefined, undefined, undefined]);
        facts[key] = { values: ["yes"] };
        if (line.outcome === "ongoing") {
          const concurrentKey = JSON.stringify([agent, ["concurrent"], undefined, undefined, undefined, undefined]);
          facts[concurrentKey] = { values: ["yes"] };
        }
      }
    }
  }

  if (extraFacts?.facts) {
    for (const [key, value] of Object.entries(extraFacts.facts)) {
      if (value !== undefined) facts[key] = value;
    }
  }
  if (extraFacts?.factQuotes) {
    for (const [key, quote] of Object.entries(extraFacts.factQuotes)) {
      factQuotes[key] = quote;
    }
  }

  const out: Patient = { facts };
  if (extraFacts?.reach) out.reach = extraFacts.reach;
  if (Object.keys(factQuotes).length > 0) out.factQuotes = factQuotes;
  return out;
}

/**
 * Deterministically project live/unresolved chart facts to a `Patient` fact map, preserving
 * verbatim chart quotes for every projected fact.
 * Excludes `replaced` facts, normalizes number keys/units, projects time windows (including
 * one-sided qualifiers), prior treatments (with pharmacological class expansion), findings,
 * and audited structured `schemaGap` clinical facts.
 */
export function projectChartToPatient(
  chart: ChartRecord,
  cancerParents?: ReadonlyMap<string, string>,
): Patient {
  if (chart.evaluable === false) {
    throw new Error(`Chart ${chart.id} is marked unevaluable: ${chart.notEvaluableReason ?? "no reason given"}`);
  }
  const base = situationToPatient(chart.situation, cancerParents);
  const facts = base.facts;
  const factQuotes: Record<string, string> = { ...(base.factQuotes ?? {}) };

  for (const fact of chart.facts) {
    if (fact.status !== "live" && fact.status !== "unresolved") continue;
    const quote = fact.quote;

    if (fact.kind === "dimension" && fact.dimension && fact.values?.length) {
      if (quote && !factQuotes[fact.dimension]) factQuotes[fact.dimension] = quote;
      if (fact.dimension === "performanceStatus" && quote) {
        factQuotes[JSON.stringify(["ecogScore", "score"])] = quote;
        factQuotes[JSON.stringify(["whoPerformanceStatus", "score"])] = quote;
      }
      if (fact.dimension === "ageBand" && quote) {
        factQuotes[JSON.stringify(["ageYears", "years"])] = quote;
      }
      if (fact.dimension === "neoadjuvantPlatinum" && quote) {
        factQuotes[JSON.stringify([canonicalTreatment("platinum"), ["neoadjuvant", "prior"], undefined, undefined, undefined, undefined])] = quote;
      }
      if (fact.dimension === "cnsMetastasisStatus" && quote) {
        for (const f of [
          "untreated-cns-metastases",
          "known-active-cns-metastases",
          "carcinomatous-meningitis",
          "untreated-brain-metastases",
          "brain-metastases",
          "cns-metastases",
        ]) {
          factQuotes["finding:" + canonicalFinding(f)] = quote;
        }
      }
      if (fact.dimension === "hccGiBleeding" && quote) {
        factQuotes["finding:" + canonicalFinding("gi-bleed-within-12-months")] = quote;
      }
      if ((fact.dimension === "hccVarices" || fact.dimension === "varicesBleedingRisk") && quote) {
        factQuotes["finding:" + canonicalFinding(IMBRAVE150_VARICES_FINDING)] = quote;
      }
      if (fact.dimension === "childPugh" && quote) {
        factQuotes[JSON.stringify(["childPughScore", "score"])] = quote;
        factQuotes["finding:" + canonicalFinding("child-pugh-score-a")] = quote;
      }
      if (fact.dimension === "cllTp53Status") {
        if (fact.values.includes("del17p-or-tp53-mutated") && quote) {
          if (/\bdel(?:etion)?\s*\(?17p\)?/i.test(quote)) {
            recordFact(facts, factQuotes, "finding:" + canonicalFinding("del-17p-detected"), { values: ["yes"] }, quote);
          }
          if (/\btp53\b/i.test(quote)) {
            recordFact(facts, factQuotes, "finding:" + canonicalFinding("tp53-mutation-detected"), { values: ["yes"] }, quote);
          }
        } else if (fact.values.includes("intact") && quote) {
          factQuotes["finding:" + canonicalFinding("del-17p-detected")] = quote;
          factQuotes["finding:" + canonicalFinding("tp53-mutation-detected")] = quote;
        }
      }
    } else if (fact.kind === "number" && typeof fact.value === "number" && fact.quantity && fact.unit != null) {
      const point: Fact =
        fact.qualifier === "more-than"
          ? { min: fact.value }
          : fact.qualifier === "less-than"
            ? { max: fact.value }
            : { min: fact.value, max: fact.value };
      const margin = "values" in point ? undefined : marginInMm(fact.quantity, fact.unit, point);
      if (margin) {
        // A chart can state several margins under one name. The closest is the one that matters, with its own quotation.
        for (const key of margin.keys) {
          const held = facts[key];
          if (isCloser(margin.bounds, held && !("values" in held) ? held : undefined)) recordFact(facts, factQuotes, key, margin.bounds, quote);
        }
        continue;
      }
      recordFact(facts, factQuotes, JSON.stringify([fact.quantity, fact.unit]), point, quote);
      const normKey = JSON.stringify(normalizeNumberKey(fact.quantity, fact.unit));
      recordFact(facts, factQuotes, normKey, point, quote);
      if (fact.quantity === "age" && fact.unit === "years") {
        recordFact(facts, factQuotes, JSON.stringify(["ageYears", "years"]), point, quote);
      } else if (fact.quantity === "karnofsky-performance-status" && fact.unit === "%") {
        recordFact(facts, factQuotes, JSON.stringify(["karnofsky", "%"]), point, quote);
      }
    } else if (fact.kind === "window" && typeof fact.value === "number" && fact.from && fact.to && fact.unit) {
      const bound: Fact =
        fact.qualifier === "more-than"
          ? { min: fact.value }
          : fact.qualifier === "less-than"
            ? { max: fact.value }
            : { min: fact.value, max: fact.value };
      recordFact(facts, factQuotes, JSON.stringify([fact.from, fact.to, fact.unit]), bound, quote);
    } else if (fact.kind === "finding" && fact.finding && fact.values?.length) {
      const val: Fact = { values: [...fact.values] };
      recordFact(facts, factQuotes, "finding:" + fact.finding, val, quote);
      recordFact(facts, factQuotes, "finding:" + canonicalFinding(fact.finding), val, quote);
    } else if (fact.kind === "treatment" && fact.agent) {
      const st = fact.statusTreatment?.toLowerCase();
      if (st === "planned") continue;
      const isOngoing = st === "ongoing" || /\bongoing\b/i.test(fact.outcome ?? "");
      const isGiven = !st || st === "given" || st === "stopped-early" || st === "completed" || st === "ongoing";
      const isNotGiven = st === "not-given" || st === "not-started";
      if (!isGiven && !isNotGiven) continue;

      const settingVariants: (string[] | undefined)[] = [];
      if (!isOngoing) settingVariants.push(["prior"]);
      else settingVariants.push(["concurrent"]);
      if (fact.setting && fact.setting !== "prior") {
        settingVariants.push([fact.setting]);
        if (!isOngoing) settingVariants.push([fact.setting, "prior"].sort());
      }
      if (!isOngoing) settingVariants.push(undefined);

      if (isGiven) {
        const agents = expandChartTreatmentAgents(fact.agent);
        if (isRccCancer(chart.situation.cancer, cancerParents) && isNonInvestigationalSystemicTreatment(fact.agent, agents)) {
          agents.push("non-investigational-systemic-anticancer-therapy-for-rcc", "systemic-therapy-for-rcc");
        }
        for (const agent of agents) {
          for (const settings of settingVariants) {
            const key = JSON.stringify([agent, settings, undefined, undefined, undefined, undefined]);
            recordFact(facts, factQuotes, key, { values: ["yes"] }, quote);
          }
        }
      } else {
        const agent = canonicalTreatment(fact.agent);
        for (const settings of settingVariants) {
          const key = JSON.stringify([agent, settings, undefined, undefined, undefined, undefined]);
          recordFact(facts, factQuotes, key, { values: ["no"] }, quote);
        }
      }
    } else if (fact.kind === "text" && fact.schemaGap) {
      const mapped = AUDITED_SCHEMA_GAP_FINDINGS[fact.schemaGap];
      if (mapped) {
        for (const item of mapped) {
          const val: Fact = { values: [...item.values] };
          recordFact(facts, factQuotes, "finding:" + item.finding, val, quote);
          recordFact(facts, factQuotes, "finding:" + canonicalFinding(item.finding), val, quote);
        }
      }
    }
  }

  return Object.keys(factQuotes).length > 0 ? { facts, factQuotes } : { facts };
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
      const chartQuotes = [
        ...new Set(
          res.witness.atoms
            .map(atom => lookupPatientFactQuote(patient, atom))
            .filter((q): q is string => typeof q === "string" && q.length > 0),
        ),
      ];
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
        ...(chartQuotes.length > 0 ? { chartQuotes } : {}),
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
  baselineNodalStatus: "baseline nodal status",
  boneSarcomaSetting: "bone sarcoma setting",
  childPugh: "Child-Pugh liver function",
  clinicalStage: "clinical stage",
  cllLine: "CLL treatment line",
  cllPriorTargeted: "prior targeted therapy",
  cupCourse: "disease course",
  gallbladderT: "gallbladder tumour stage",
  gtnSetting: "gestational trophoblastic neoplasia risk group",
  hccGiBleeding: "GI bleeding history",
  hccSetting: "HCC treatment setting",
  hccVarices: "esophageal varices status",
  mesoCheckpointHistory: "prior checkpoint therapy",
  neoadjuvantHer2Therapy: "neoadjuvant HER2 therapy",
  neoadjuvantImmunotherapy: "neoadjuvant immunotherapy",
  osteosarcomaMtpGroup: "osteosarcoma treatment group",
  penileSetting: "penile cancer setting",
  performanceStatus: "performance status",
  phase: "treatment phase",
  residualNodes: "residual lymph nodes",
  thymicHistology: "thymic tumour histology",
  varicesBleedingRisk: "variceal bleeding risk",
};

const QUANTITY_LABELS: Record<string, string> = {
  age: "age",
  ageYears: "age",
  ecogScore: "ECOG performance status",
  karnofsky: "Karnofsky performance status",
  marginClearanceMm: "DCIS surgical margin clearance",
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
  "checkmate-214": "CheckMate 214",
  "checkmate-227": "CheckMate 227",
  "cll13-gaia": "CLL13/GAIA",
  "destiny-breast05": "DESTINY-Breast05",
  himalaya: "HIMALAYA",
  imbrave150: "IMbrave150",
  "keynote-024": "KEYNOTE-024",
  "keynote-024-189": "KEYNOTE-024 / KEYNOTE-189",
  "keynote-189": "KEYNOTE-189",
  "keynote-407": "KEYNOTE-407",
  "keynote-426": "KEYNOTE-426",
  reflect: "REFLECT",
  "sso-astro-asco-dcis-margin": "SSO/ASTRO/ASCO DCIS Margin Guideline",
  therap: "TheraP",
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
    if (bounds.minExclusive && bounds.maxExclusive) {
      return `above ${bounds.min} to below ${bounds.max}${unitSuffix}`;
    }
    if (bounds.minExclusive) {
      return `above ${bounds.min} up to ${bounds.max}${unitSuffix}`;
    }
    if (bounds.maxExclusive) {
      return `${bounds.min} to below ${bounds.max}${unitSuffix}`;
    }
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

/** "at least 1 lines" reads as "at least 1 line". */
function formatTreatmentCount(text: string): string {
  return text.replace(/(?<![\d.])1 (cycle|line|dose)s$/, "1 $1");
}

/** NICE's advice is cited for a radial margin or one whose side is not stated, never for skin or chest wall alone. */
function describeDcisMargin(closest: Bounds, radial: Bounds | undefined): string {
  const radialClose = isUnder(radial, 2);
  const onInk = closest.max === 0;
  // The closest margin is itself radial (or unstated) unless a named anterior or posterior margin is closer.
  if (radialClose && !isCloser(closest, radial)) {
    return onInk
      ? "DCIS at the cut edge (0 mm, tumour on ink) fails the 2 mm DCIS margin standard; NICE NG101 1.4.3 offers further surgery (re-excision or mastectomy) rather than treating whole-breast irradiation as settled clear-margin therapy."
      : `DCIS treated with breast-conserving surgery and whole-breast irradiation uses a 2 mm margin standard (distinct from invasive cancer's 1 mm / no-ink-on-tumor guidance); the stated margin clearance is ${marginText(closest)}, so discuss re-excision weighing residual calcifications, extent of DCIS near the margin, anatomic boundary, and cosmesis.`;
  }
  const side = `DCIS treated with breast-conserving surgery and whole-breast irradiation uses a 2 mm margin standard; the stated clearance is ${onInk ? "0 mm (tumour on ink)" : marginText(closest)} at an anterior (skin) or posterior (chest wall) margin. The guideline weighs these margins differently from margins next to remaining breast tissue, and NICE's advice on further surgery covers radial margins only. Ask whether any breast tissue remains there and whether re-excision would help.`;
  return radialClose && radial
    ? `${side} A radial margin is also close, at ${marginText(radial)}: NICE NG101 ${radial.max === 0 ? "1.4.3 offers" : "1.4.4 considers"} further surgery (re-excision or mastectomy) for that.`
    : side;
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
  const hasPrimaryNodeNegWitness = witness.atoms.some(
    a => a.atom === "dimension" && a.dimension === "axillaryNodes" && a.values.length === 1 && a.values[0] === "none",
  );
  // An atom the patient matches can only fail a rule from under a `not`: the trial ruled that fact out. An atom the
  // patient does not match failed as a requirement, or, beside a matched exclusion, as the exception to it.
  // `statedAs` cannot decide this: "No prior chemotherapy" is stored as `required` with a `not`.
  const matched = (a: Atom) => evaluateAtom(a, patient) === "met";
  const failedException = rule.statedAs === "excluded" && witness.atoms.some(matched);
  for (const atom of witness.atoms) {
    const fact = lookupPatientFact(patient, atom);
    if (atom.atom === "dimension" && fact && "values" in fact && fact.values.length > 0) {
      if (atom.dimension === "axillaryNodes" && atom.values.length === 1 && atom.values[0] === "none" && fact.values.includes("none")) {
        parts.push("Trial excluded node-negative disease; the stated situation is node-negative.");
        continue;
      }
      if (atom.dimension === "baselineNodalStatus" && atom.values.length === 1 && atom.values[0] === "cN0" && fact.values.includes("cN0")) {
        parts.push("Trial excluded node-negative disease at diagnosis; the stated baseline nodal status is cN0.");
        continue;
      }
      if (hasPrimaryNodeNegWitness && atom.dimension === "phase" && atom.values.includes("post-neoadjuvant") && !fact.values.includes("post-neoadjuvant")) {
        continue;
      }
      const dim = formatDimensionName(atom.dimension);
      const patientText = formatValueList(fact.values);
      const overlaps = fact.values.some(v => atom.values.includes(v));
      if (overlaps) {
        parts.push(`Trial excluded patients when ${dim} is ${patientText}; the stated situation is ${patientText}.`);
      } else if (failedException) {
        parts.push(`Trial made an exception when ${dim} is ${formatValueList(atom.values)}; the stated situation is ${patientText}.`);
      } else {
        parts.push(`Trial required ${dim} to be ${formatValueList(atom.values)}; the stated situation is ${patientText}.`);
      }
    } else if (atom.atom === "number" && fact && !("values" in fact)) {
      const qty = formatQuantityName(atom.quantity);
      const range = formatNumericRange(atom, atom.unit);
      const stated = formatNumericFact(fact, atom.unit);
      if (atom.quantity === "marginClearanceMm" && rule.id === DCIS_WBI_MARGIN_RULE.id && stated) {
        parts.push(describeDcisMargin(fact, closestDcisRadialMargin(patient)));
        continue;
      }
      if (range && stated) {
        const verb = matched(atom) ? "excluded" : failedException ? "made an exception for" : "required";
        parts.push(`Trial ${verb} ${qty} ${range}; the stated situation is ${stated}.`);
      }
    } else if (atom.atom === "finding" && fact && "values" in fact && fact.values.length > 0) {
      if (atom.finding === "fdg-psma-discordant-disease" && fact.values.includes("yes")) {
        parts.push("Trial excluded FDG-positive disease with minimal PSMA expression (FDG/PSMA discordance); the stated finding reports an FDG-avid, PSMA-negative lesion.");
        continue;
      }
      const label = humanizeToken(atom.finding);
      const patientText = formatValueList(fact.values);
      const overlaps = fact.values.some(v => atom.values.includes(v));
      if (overlaps) {
        parts.push(`Trial excluded patients when ${label} is ${patientText}; the stated finding is ${patientText}.`);
      } else if (failedException) {
        parts.push(`Trial made an exception when ${label} is ${formatValueList(atom.values)}; the stated finding is ${patientText}.`);
      } else {
        parts.push(`Trial required ${label} to be ${formatValueList(atom.values)}; the stated finding is ${patientText}.`);
      }
    } else if (atom.atom === "window" && fact && !("values" in fact)) {
      const fromLabel = humanizeToken(atom.from);
      const toLabel = humanizeToken(atom.to);
      const range = formatNumericRange(atom, atom.unit);
      const stated = formatNumericFact(fact, atom.unit);
      if (range && stated) {
        const verb = matched(atom) ? "excluded a" : failedException ? "made an exception for a" : "required";
        parts.push(`Trial ${verb} time from ${fromLabel} to ${toLabel} of ${range}; the stated interval is ${stated}.`);
      }
    } else if (atom.atom === "treatment" && fact) {
      const rawSlug = atom.agentOrClass.toLowerCase();
      const agent =
        rawSlug === "non-investigational-systemic-anticancer-therapy-for-rcc"
          ? "systemic anticancer therapy for RCC"
          : humanizeToken(atom.agentOrClass);
      const phrase = /\b(?:therapy|treatment)\b/i.test(agent) ? agent : `${agent} treatment`;
      const timing = atom.settings?.includes("concurrent") && !atom.settings.includes("prior") ? "concurrent" : "prior";
      const verb = matched(atom) ? "excluded" : failedException ? "made an exception for" : "required";
      if (atom.count && !("values" in fact)) {
        const amount = formatTreatmentCount(formatNumericRange(atom.count, atom.count.unit));
        const stated = formatTreatmentCount(formatNumericFact(fact, atom.count.unit));
        if (amount && stated) parts.push(`Trial ${verb} ${amount} of ${timing} ${phrase}; the stated history is ${stated}.`);
      } else if (!matched(atom)) {
        parts.push(`Trial ${verb} ${timing} ${phrase} not matched by the stated history.`);
      } else if (rule.statedAs === "required") {
        parts.push(`Trial required no ${timing} ${phrase}; the stated history includes it.`);
      } else {
        parts.push(`Trial excluded ${timing} ${phrase} matching the stated history.`);
      }
    }
  }
  if (parts.length > 0) return [...new Set(parts)].join(" ");
  return "The stated clinical situation falls outside a checked entry criterion for this trial.";
}

/**
 * Plain-language patient-facing explanation of why a situation dimension mismatch ruled an option out.
 * Uses no raw camelCase slugs or em/en dashes.
 */
export function describeEligibilityGapReason(gap: DimensionGap): string {
  if (gap.dimension === "breastProcedure" && String(gap.claim) === "planning" && String(gap.result) === "conservation") {
    return "The first operation is done. If more surgery is needed, ask whether re-excision or mastectomy fits.";
  }
  const dim = gap.dimension === "cancer" ? "cancer type" : formatDimensionName(gap.dimension);
  const expected = Array.isArray(gap.claim) ? formatValueList(gap.claim) : "";
  const stated = Array.isArray(gap.result) ? formatValueList(gap.result) : "";
  if (expected && stated) {
    return `Option requires ${dim} to be ${expected}; the stated situation is ${stated}.`;
  }
  if (expected) {
    return `Option requires ${dim} to be ${expected}.`;
  }
  return `Option does not apply to the stated ${dim}.`;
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
    const fact = lookupPatientFact(patient, atom);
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
