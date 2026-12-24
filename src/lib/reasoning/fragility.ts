import { isReasoningEligibleResult } from "@/lib/paper-result";
import { ArgumentGraph, type Claim } from "./argument";
import { optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { compareOptions, GRADE_TIERS, type GradeTier, type OptionComparison } from "./reasoner";
import type { Situation } from "./situation";

export type StudySupportSummary = {
  studyId: string;
  studyLabel: string;
  randomized: boolean;
  sampleSize: number | null;
  certainty: GradeTier;
  /** The strongest supporting effect claim from this study for this option. */
  primaryClaimId: string;
  primaryClaimSummary: string;
  primaryEndpoint: string | null;
  /** Result ids belonging to this study that support the option's closure. */
  resultIds: string[];
  /** Verdict returned by `compareOptions` when this study's supporting lines are removed. */
  verdictWithout: OptionComparison["verdict"];
  /** True when removing this single study drops the verdict from `supported`. */
  critical: boolean;
};

export type EvidenceFoundationKind = "single-study" | "joint-studies" | "multi-study";

export type OptionEvidenceFoundation = {
  kind: EvidenceFoundationKind;
  /** Concise reader-facing label, e.g. "Rests on one study" or "Backed by 2 independent studies". */
  label: string;
  /** Number of distinct supporting studies in the option's supporting closure. */
  studyCount: number;
  /** Studies whose removal causes the supported verdict to fall. */
  criticalStudies: StudySupportSummary[];
  /** All supporting studies evaluated in the leave-one-study-out rerun. */
  studies: StudySupportSummary[];
  /** Primary critical study (when fragile), or strongest supporting study (when multi-study). */
  primaryStudy: StudySupportSummary;
  /** Plain-language sentence naming the specific finding that would change the answer if removed. */
  whatWouldChange: string;
};

const RANDOMIZED_INFERENCES = new Set(["randomized-comparison", "randomized-subgroup"]);

function tierRank(t: GradeTier): number {
  return t === "untested" ? GRADE_TIERS.length : GRADE_TIERS.indexOf(t);
}

/**
 * Canonical study key for a cited result: the trial id on the cohort chain when present,
 * otherwise the root trial cohort id, otherwise the cohort id, otherwise `pmid:<pmid>`.
 */
export function studyKeyForResult(g: ArgumentGraph, resultId: string): string {
  const entry = g.results.get(resultId);
  const res = entry?.result;
  const co = res && "cohort" in res ? res.cohort : undefined;
  if (!co) return `pmid:${entry?.pmid ?? resultId}`;
  const chain = g.cohortChain(co);
  const trial = chain.map(x => g.cohorts.get(x)?.trial).find(Boolean);
  const root = g.rootCohorts(co)[0];
  return trial ?? root ?? co;
}

const UPPER_TOKENS = new Set([
  "nsclc", "sclc", "tnbc", "her2", "hr", "os", "pfs", "dfs", "efs", "idfs", "rfs", "cr", "orr",
  "cll", "dlbcl", "aml", "mds", "cml", "all", "mm", "hcc", "rcc", "crc", "gist", "gbm", "hnscc",
  "bcc", "scc", "ipd", "mri", "pci", "crt", "rt", "adt", "ebrt", "pmrt", "wbi", "psma",
  "rtog", "swog", "ecog", "eortc", "nsabp", "gog", "ncic", "calgb", "ukcccr", "jco", "jcop",
  "brt", "act", "poems", "titan", "arches", "enzamet", "vision", "therap", "latitude", "stampede",
  "ascent", "olympiad", "olympia", "embraca", "her2climb", "avaglio", "grid", "voyager", "chhip",
  "supremo", "create", "katherine", "monarch", "monaleesa", "paloma", "solar", "flaura", "adaura",
  "pacific", "checkmate", "keynote", "impower", "imvigor", "destiny", "tropion", "datopotamab",
  "card", "amaros", "prima", "norpact", "prodige",
]);

function formatStudyLabel(studyId: string, cohortDescription?: string): string {
  if (studyId.startsWith("pmid:")) return `PubMed ${studyId.slice(5)}`;
  if (/^nct\d+$/i.test(studyId)) return studyId.toUpperCase();
  const parts = studyId.split("-").filter(Boolean);
  if (!parts.length) return cohortDescription || studyId;
  return parts
    .map(p => {
      const low = p.toLowerCase();
      if (UPPER_TOKENS.has(low) || /^[ivx]+$/i.test(p)) return p.toUpperCase();
      if (/^[a-z]+\d+[a-z0-9]*$/i.test(p)) {
        const match = p.match(/^([a-z]+)(\d+[a-z0-9]*)$/i);
        if (match && UPPER_TOKENS.has(match[1].toLowerCase())) {
          return `${match[1].toUpperCase()}${match[2].toUpperCase()}`;
        }
        return p.charAt(0).toUpperCase() + p.slice(1);
      }
      return p.charAt(0).toUpperCase() + p.slice(1);
    })
    .join("-");
}

function sampleSizeForResults(g: ArgumentGraph, resultIds: readonly string[]): number | null {
  let best: number | null = null;
  for (const rid of resultIds) {
    const res = g.results.get(rid)?.result;
    if (!res) continue;
    const coId = "cohort" in res ? res.cohort : undefined;
    const co = coId ? g.cohorts.get(coId) : undefined;
    const rootId = coId ? g.rootCohorts(coId)[0] : undefined;
    const rootCo = rootId ? g.cohorts.get(rootId) : undefined;
    const nAnalysed = "nAnalysed" in res && typeof res.nAnalysed === "number" ? res.nAnalysed : undefined;
    const candidate = rootCo?.n ?? co?.n ?? nAnalysed ?? null;
    if (typeof candidate === "number" && candidate > 0) {
      if (best === null || candidate > best) best = candidate;
    }
  }
  return best;
}

function isSingleArmLine(g: ArgumentGraph, claim: Claim, resultId: string, inference: string): boolean {
  if (inference === "single-arm") return true;
  const res = g.results.get(resultId)?.result;
  return Boolean(res && "groupBasis" in res && res.groupBasis === "single-group");
}

/**
 * Return a shallow-cloned `ArgumentGraph` with every supporting evidence line belonging to `studyId`
 * stripped from claims, and with fresh derived caches so `compareOptions` recomputes cleanly.
 */
export function graphWithoutStudy(base: ArgumentGraph, studyId: string): ArgumentGraph {
  const modified = new Map(base.claims);
  for (const [id, c] of base.claims) {
    const hasStudy = c.evidence.some(
      l => l.result && l.direction === "supports" && studyKeyForResult(base, l.result) === studyId,
    );
    if (hasStudy) {
      modified.set(id, {
        ...c,
        evidence: c.evidence.filter(
          l => !(l.result && l.direction === "supports" && studyKeyForResult(base, l.result) === studyId),
        ),
      });
    }
  }
  const clone = Object.create(ArgumentGraph.prototype) as ArgumentGraph;
  Object.assign(clone, base, { claims: modified, derived: undefined });
  return clone;
}

function collectSupportingClosure(g: ArgumentGraph, option: DecisionOption): Set<string> {
  const closure = new Set<string>();
  for (const arg of option.argumentsFor) {
    closure.add(arg.claim);
    for (const p of g.premisesOf(arg.claim)) closure.add(p);
  }
  return closure;
}

function buildWhatWouldChange(
  kind: EvidenceFoundationKind,
  criticalStudies: readonly StudySupportSummary[],
  studies: readonly StudySupportSummary[],
): string {
  if (kind === "single-study") {
    const s = criticalStudies[0];
    const target = s.verdictWithout === "contested" ? "contested" : "uncertain";
    const finding = s.primaryClaimSummary.replace(/\.$/, "");
    return `Without ${s.studyLabel} (${finding}), this option's verdict would drop from supported to ${target}.`;
  }
  if (kind === "joint-studies") {
    const parts = criticalStudies.map(s => `${s.studyLabel} (${s.primaryClaimSummary.replace(/\.$/, "")})`);
    return `Removing either ${parts.join(" or ")} would drop this option's verdict from supported.`;
  }
  const names = studies.map(s => s.studyLabel).join(", ");
  return `Removing any single study (${names}) leaves this option supported by the remaining evidence.`;
}

/**
 * Run leave-one-study-out fragility analysis for a single `(model, option, situation)` branch
 * using the real `compareOptions` reasoning engine.
 *
 * Returns `null` when the option's verdict in this situation is not `"supported"`.
 */
export function assessBranchFragility(
  g: ArgumentGraph,
  model: DecisionModel,
  option: DecisionOption,
  situation: Situation,
): OptionEvidenceFoundation | null {
  const baseline = compareOptions(g, model, situation).options.find(x => x.id === option.id);
  if (!baseline || baseline.verdict !== "supported") return null;

  const closure = collectSupportingClosure(g, option);
  const summaryByClaim = new Map(option.argumentsFor.map(a => [a.claim, a.summary]));
  const tierByClaim = new Map(baseline.for.map(a => [a.claim, a.tier]));

  // Map each supporting study -> results, claims, randomized flag
  const studyMap = new Map<
    string,
    {
      resultIds: Set<string>;
      claimIds: Set<string>;
      randomized: boolean;
      cohortDescription?: string;
    }
  >();

  for (const cid of closure) {
    const claim = g.claims.get(cid);
    if (!claim) continue;
    for (const line of claim.evidence) {
      if (!line.result || line.direction !== "supports") continue;
      const cited = g.results.get(line.result);
      if (!cited || !isReasoningEligibleResult(cited.result)) continue;
      const sid = studyKeyForResult(g, line.result);
      let entry = studyMap.get(sid);
      if (!entry) {
        const coId = "cohort" in cited.result ? cited.result.cohort : undefined;
        const co = coId ? g.cohorts.get(coId) : undefined;
        entry = { resultIds: new Set(), claimIds: new Set(), randomized: false, cohortDescription: co?.description };
        studyMap.set(sid, entry);
      }
      entry.resultIds.add(line.result);
      entry.claimIds.add(cid);
      if (RANDOMIZED_INFERENCES.has(line.inference) && !isSingleArmLine(g, claim, line.result, line.inference)) {
        entry.randomized = true;
      }
    }
  }

  if (studyMap.size === 0) return null;

  const studies: StudySupportSummary[] = [];
  for (const [studyId, info] of studyMap.entries()) {
    const gMinus = graphWithoutStudy(g, studyId);
    const rerun = compareOptions(gMinus, model, situation).options.find(x => x.id === option.id)!;
    const verdictWithout = rerun.verdict;
    const critical = verdictWithout !== "supported";

    // Pick the strongest supporting effect claim for this option from this study (or any strongest claim in closure)
    const directOptionClaims = [...info.claimIds].filter(cid => summaryByClaim.has(cid));
    const candidateClaims = directOptionClaims.length ? directOptionClaims : [...info.claimIds];
    candidateClaims.sort((a, b) => {
      const ca = g.claims.get(a);
      const cb = g.claims.get(b);
      const aEffect = ca?.kind === "effect" ? 0 : 1;
      const bEffect = cb?.kind === "effect" ? 0 : 1;
      if (aEffect !== bEffect) return aEffect - bEffect;
      const ta = tierByClaim.get(a) ?? g.gradeClaim(a).tier;
      const tb = tierByClaim.get(b) ?? g.gradeClaim(b).tier;
      if (tierRank(ta) !== tierRank(tb)) return tierRank(ta) - tierRank(tb);
      return a.localeCompare(b);
    });

    const primaryClaimId = candidateClaims[0];
    const primaryClaim = g.claims.get(primaryClaimId);
    const primaryCertainty = tierByClaim.get(primaryClaimId) ?? g.gradeClaim(primaryClaimId).tier;
    const primaryClaimSummary = summaryByClaim.get(primaryClaimId) ?? primaryClaim?.statement ?? primaryClaimId;

    // Find endpoint from binding of a supporting result on primaryClaim
    let primaryEndpoint: string | null = null;
    for (const rid of info.resultIds) {
      const binding = g.bindings.get(rid);
      if (binding?.endpoint) {
        primaryEndpoint = binding.endpoint;
        break;
      }
    }

    const resultIds = [...info.resultIds].sort();
    studies.push({
      studyId,
      studyLabel: formatStudyLabel(studyId, info.cohortDescription),
      randomized: info.randomized,
      sampleSize: sampleSizeForResults(g, resultIds),
      certainty: primaryCertainty,
      primaryClaimId,
      primaryClaimSummary,
      primaryEndpoint,
      resultIds,
      verdictWithout,
      critical,
    });
  }

  studies.sort((a, b) => {
    if (a.critical !== b.critical) return a.critical ? -1 : 1;
    if (tierRank(a.certainty) !== tierRank(b.certainty)) return tierRank(a.certainty) - tierRank(b.certainty);
    return a.studyId.localeCompare(b.studyId);
  });

  const criticalStudies = studies.filter(s => s.critical);
  const kind: EvidenceFoundationKind =
    criticalStudies.length === 1
      ? "single-study"
      : criticalStudies.length > 1
        ? "joint-studies"
        : "multi-study";

  const label =
    kind === "single-study"
      ? "Rests on one study"
      : kind === "joint-studies"
        ? `Rests on ${criticalStudies.length} required studies`
        : `Backed by ${studies.length} independent studies`;

  return {
    kind,
    label,
    studyCount: studies.length,
    criticalStudies,
    studies,
    primaryStudy: criticalStudies[0] ?? studies[0],
    whatWouldChange: buildWhatWouldChange(kind, criticalStudies, studies),
  };
}

/**
 * Assess leave-one-study-out fragility for a decision option across its own `optionSituations(option)` branches.
 * Returns the foundation for the first supported branch, or `null` if no branch is supported.
 */
export function assessOptionFragility(
  g: ArgumentGraph,
  model: DecisionModel,
  option: DecisionOption,
): OptionEvidenceFoundation | null {
  for (const s of optionSituations(option)) {
    const res = assessBranchFragility(g, model, option, s);
    if (res) return res;
  }
  return null;
}
