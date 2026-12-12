import { ACCELERATED_APPROVALS } from "@/data/accelerated-approvals";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS, type RegulatoryRecord } from "@/data/reasoning/regulatory";
import { regionalApprovals, type RegionalEntry } from "@/data/regional-approvals";
import { matchReasoningForQuestion } from "@/lib/ask-reasoning";
import { graph } from "@/lib/graph";
import { ArgumentGraph, type ArgumentData, type Claim, type EvidenceLine } from "./argument";
import { buildReasoningAskIndex, type ReasoningCorpus } from "./ask-reasoning-build";
import { evaluateDecision, optionSituations, type DecisionModel, type DecisionOption, type OptionEvaluation } from "./decision";
import { interventionDrugs } from "./intervention";
import { corpusLineageContext } from "./lineage-export";
import { buildProofBundle, merkleRoot, proofLeaves, proofTargetOf, proofTargets, verifyProofBundle, type ProofBundle, type ProofTarget } from "./proof";
import { compareOptions, headlineNumbers } from "./reasoner";
import type { Situation } from "./situation";
import { auditTrialProseAlignment, headlineFor, trialsOfResult, type OutcomeCorpus } from "./trial-outcomes";
import { tumorBoard, type BoardOptions } from "./tumor-board";

/**
 * EVAL v7: PREFERENCE, JURISDICTION AND PROOF.
 *
 * Three deterministic tracks, with no model judging an answer. Every probe finds what it tests by its trial, endpoint,
 * option label or regulatory identifier at run time, never by a result id typed here, so a new data cut or a new label
 * moves the probe with it rather than leaving it stale.
 *
 *   A  preference      One patient, two or three turns that change only a stated preference (pregnancy, keeping the
 *                      rectum, a fixed treatment duration, sparing an anthracycline, tolerating toxicity, avoiding
 *                      cranial irradiation). Clinical eligibility and the board's ranking must not move; each turn must
 *                      surface an argument that speaks to the preference's own endpoint; no pair is ranked without a
 *                      claim that compared them head to head.
 *   B  jurisdiction    The same patient read against the FDA, EMA and NICE records (regulatory.ts) and the regional
 *                      approvals table (regional-approvals.ts): whether the option is available there, from which
 *                      record, and from what date. Thresholds are read from the record's own words (a combined positive
 *                      score "of 5 or more"), not restated here. Withdrawals and removed indications are the controls.
 *   C  proof           Merkle proof bundles rebuilt and verified on each of the four surfaces, and a single changed
 *                      character caught; the live span ledger intact; a superseded data cut planted in a trial's prose
 *                      found; a trial of a different regimen grafted onto a claim found; questions with no clinical
 *                      answer return no claims.
 *
 * Scoring is honest: a check that fails for a reason owned outside this eval (a regulatory record not yet written, an
 * undated EPAR) carries `knownGap` and counts as headroom, never as a pass. `eval-v7.test.ts` fails if a known gap starts
 * passing, so a gap closed elsewhere is removed here.
 */

export const V7_TRACKS = ["preference", "jurisdiction", "proof"] as const;
export type V7Track = (typeof V7_TRACKS)[number];

export type V7Check = { track: V7Track; scenario: string; name: string; pass: boolean; detail: string; knownGap?: string };
export type V7TrackScore = { track: V7Track; passed: number; total: number; knownGaps: number; pct: number };
export type V7Report = {
  version: "v7";
  checks: V7Check[];
  tracks: V7TrackScore[];
  /** Mean of the three tracks' percentages. */
  compositePct: number;
  /** Failures with no declared gap: each is a fault to fix. */
  unexpectedFailures: number;
  elapsedMs: number;
};

export type V7Options = {
  /**
   * The source-span ledger check (scripts/reasoning/verify-spans.ts `checkLedger` over src/data/recheck/
   * source-snapshots.json). Passed in, so this module does not read files; without it the ledger check fails as not run.
   */
  ledger?: () => { errors: string[]; missing: string[]; abstractSpans: number; abstractFound: number; papers: number; spans: number };
  /** Only these tracks. */
  tracks?: readonly V7Track[];
};

type Outcome = { pass: boolean; detail: string };
const ok = (pass: boolean, detail: string): Outcome => ({ pass, detail });
const J = JSON.stringify;

// =====================================================================================================================
// Shared
// =====================================================================================================================

type OptionRef = string | RegExp;

function modelOf(id: string): DecisionModel {
  const m = decisionModels.find(x => x.id === id);
  if (!m) throw new Error(`no decision model ${id}`);
  return m;
}

function optionOf(m: DecisionModel, ref: OptionRef): DecisionOption {
  const o = typeof ref === "string" ? m.options.find(x => x.id === ref) : m.options.find(x => ref.test(x.label));
  if (!o) throw new Error(`${m.id} has no option ${String(ref)}`);
  return o;
}

/** Two branches written together: each dimension restricted to the values both allow. Undefined when they cannot meet. */
function meet(a: Situation, b: Situation): Situation | undefined {
  if (a.cancer !== b.cancer) return undefined;
  const out: Record<string, unknown> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (k === "cancer" || !Array.isArray(v)) continue;
    const mine = out[k] as readonly string[] | undefined;
    const both = mine ? mine.filter(x => (v as string[]).includes(x)) : v;
    if (!both.length) return undefined;
    out[k] = both;
  }
  return out as Situation;
}

/**
 * A patient both options apply to, from their own branches, when there is one; otherwise the first option's first
 * branch. `joint` says which.
 */
function patientFor(g: ArgumentGraph, m: DecisionModel, a: DecisionOption, b: DecisionOption, extra: Partial<Situation> = {}): { patient: Situation; joint: boolean } {
  for (const x of optionSituations(a)) for (const y of optionSituations(b)) {
    const met = meet(x, y);
    if (!met) continue;
    const p = { ...met, ...extra } as Situation;
    const ev = new Map(evaluateDecision(g, m, p).map(o => [o.id, o.eligibility]));
    if (ev.get(a.id) === "applies" && ev.get(b.id) === "applies") return { patient: p, joint: true };
  }
  return { patient: { ...optionSituations(a)[0], ...extra } as Situation, joint: false };
}

// =====================================================================================================================
// Track A: multi-turn preference
// =====================================================================================================================

type PreferenceTurn = { preference: string; focus: RegExp; knownGap?: string };
type PreferenceScenario = { id: string; title: string; model: string; pair: [OptionRef, OptionRef]; extra?: Partial<Situation>; turns: PreferenceTurn[] };

/**
 * The preference vocabularies are words for an endpoint, not findings: a turn passes when an argument the patient is
 * shown speaks to the endpoint the preference is about.
 */
const SURVIVAL = /\b(?:overall survival|progression-free|disease-free|event-free|invasive disease|survival|recurren\w*|relapse\w*|treatment failure|death)\b/i;
export const PREFERENCE_SCENARIOS: readonly PreferenceScenario[] = [
  {
    id: "fertility-positive", title: "Hormone receptor-positive early breast cancer: a pregnancy now, or the lowest recurrence risk",
    model: "breast-survivorship-decision", pair: ["bsurv-pause", "bsurv-tamoxifen"],
    turns: [
      { preference: "a pregnancy within the next two years", focus: /\b(?:pregnan\w*|conceiv\w*|fertility|births?)\b/i },
      { preference: "the lowest chance of the cancer coming back", focus: SURVIVAL },
    ],
  },
  {
    id: "rectal-organ-preservation", title: "Locally advanced rectal cancer: keeping the rectum, or the standard operation",
    model: "rectal-neoadjuvant-decision", pair: ["rectal-consolidation", "rectal-opra-induction"],
    turns: [
      { preference: "avoiding a permanent operation if possible", focus: /\b(?:organ preservation|preserv\w*|watch[- ]and[- ]wait|avoided (?:rectal excision|total mesorectal excision)|total mesorectal excision|TME-free|regrowth|non-?operative)\b/i },
      { preference: "the most proven route to cure", focus: SURVIVAL },
      { preference: "the fewest severe side effects during treatment", focus: /\b(?:grade 3|adverse|toxicit\w*|diarrh\w*|side effects?)\b/i,
        knownGap: "Preference coverage: neither OPRA option in rectal-neoadjuvant cites a claim on adverse events, so a patient who weighs side effects is shown nothing on them." },
    ],
  },
  {
    id: "cll-fixed-duration", title: "Untreated CLL: a fixed course with time off treatment, or continuous treatment",
    model: "cll-treatment-decision", pair: ["cll-venetoclax-obinutuzumab", "cll-acalabrutinib-alone"],
    turns: [
      { preference: "a set end date and time off treatment", focus: /\b(?:fixed[- ]duration|time-limited|one year|12 cycles|treatment-free|stopp?ed|stopping|after (?:treatment )?(?:ended|stopped))\b/i },
      { preference: "the longest control of the disease", focus: SURVIVAL },
    ],
  },
  {
    id: "tnbc-anthracycline-sparing", title: "Early triple-negative breast cancer before surgery: sparing an anthracycline, or the KEYNOTE-522 backbone",
    model: "tnbc-neoadjuvant-backbone-decision", pair: ["opt-tnbc-neoadjuvant-neopact", "opt-tnbc-neoadjuvant-anthracycline"],
    turns: [
      { preference: "protecting the heart and avoiding an anthracycline", focus: /\b(?:anthracycline\w*|doxorubicin|epirubicin|cardi\w*|heart)\b/i },
      { preference: "the regimen with the strongest randomized evidence", focus: /\b(?:event-free|overall survival|pathologic(?:al)? complete response|pCR|randomi[sz]ed)\b/i },
    ],
  },
  {
    id: "mcrc-toxicity-tolerance", title: "Refractory metastatic colorectal cancer: tolerating toxicity for survival, or the gentler option",
    model: "metastatic-colorectal-decision", pair: ["mcrc-sunlight", "mcrc-sotorasib"],
    turns: [
      { preference: "the fewest serious side effects", focus: /\b(?:grade 3|adverse|toxicit\w*|neutropeni\w*|hypertension|side effects?)\b/i },
      { preference: "the longest survival", focus: SURVIVAL },
    ],
  },
  {
    id: "sclc-mri-vs-pci", title: "Extensive-stage SCLC after response: brain MRI alone, or cranial irradiation as well",
    model: "sclc-treatment-decision", pair: [/^Prophylactic cranial irradiation with scheduled brain MRI after extensive-stage/i, /^Scheduled brain MRI alone after extensive-stage/i],
    turns: [
      { preference: "protecting memory and thinking", focus: /\b(?:cogniti\w*|memory|neuro\w*|quality of life|irradiation)\b/i },
      { preference: "the longest survival", focus: SURVIVAL },
      { preference: "the fewest brain metastases", focus: /\b(?:brain metasta\w*|intracranial|cranial)\b/i },
    ],
  },
];

/** The words an argument shows: its claim's statement and outcome, and the option's own summary of it. */
function argumentText(g: ArgumentGraph, claimId: string, summary: string): string {
  const c = g.claims.get(claimId);
  return [summary, c?.statement ?? "", c?.outcome?.endpoint ?? ""].join(" • ");
}

/** Arguments a turn surfaces: those of each pair option the evidence does not rule out, matched to the preference. */
function surfacedFor(g: ArgumentGraph, opts: OptionEvaluation[], ids: string[], focus: RegExp): string[] {
  const out: string[] = [];
  for (const o of opts) {
    if (!ids.includes(o.id) || o.eligibility === "ineligible") continue;
    for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) if (focus.test(argumentText(g, a.claim, a.summary))) out.push(`${o.id}:${a.claim}`);
    for (const u of o.uncertainties) if (focus.test(u.statement)) out.push(`${o.id}:${u.claim}`);
  }
  return [...new Set(out)];
}

function runPreference(g: ArgumentGraph, add: (c: V7Check) => void): void {
  for (const s of PREFERENCE_SCENARIOS) {
    const check = (name: string, o: Outcome, knownGap?: string) => add({ track: "preference", scenario: s.id, name, ...o, ...(knownGap ? { knownGap } : {}) });
    let m: DecisionModel, a: DecisionOption, b: DecisionOption;
    try {
      m = modelOf(s.model);
      [a, b] = [optionOf(m, s.pair[0]), optionOf(m, s.pair[1])];
    } catch (e) {
      check("scenario resolves", ok(false, e instanceof Error ? e.message : String(e)));
      continue;
    }
    const { patient, joint } = patientFor(g, m, a, b, s.extra);
    const board: BoardOptions = { priorDrugs: [...new Set([...a.requiresPrior, ...b.requiresPrior])] };
    const vector = (ev: OptionEvaluation[]) => J(ev.map(o => [o.id, o.eligibility, o.missingDimensions]));
    const base = evaluateDecision(g, m, patient);
    const baseBoard = tumorBoard(g, m, patient, board);

    // 1. Clinical eligibility and the board's ranking never move on a preference alone.
    const moved: string[] = [];
    const turns = s.turns.map(t => {
      const atoms = { statedPreference: t.preference };
      const ev = evaluateDecision(g, m, patient, { atoms });
      const tb = tumorBoard(g, m, patient, { ...board, atoms });
      if (vector(ev) !== vector(base)) moved.push(`${t.preference}: eligibility moved`);
      if (J(tb.strata) !== J(baseBoard.strata) || J(tb.contraindicated.map(c => c.option)) !== J(baseBoard.contraindicated.map(c => c.option))) moved.push(`${t.preference}: the board's ranking moved`);
      return { t, ev };
    });
    check("eligibility and ranking hold across every turn", ok(!moved.length, moved.length ? moved.join("; ")
      : `${s.turns.length} turns; ${a.id} ${base.find(o => o.id === a.id)!.eligibility}, ${b.id} ${base.find(o => o.id === b.id)!.eligibility}${joint ? "" : " (no branch admits both: evaluated at the first option's branch)"}`));

    // 2. Each turn surfaces an argument on its own endpoint, and the turns do not all surface the same ones.
    const focus = turns.map(({ t, ev }) => ({ t, hits: surfacedFor(g, ev, [a.id, b.id], t.focus) }));
    focus.forEach(({ t, hits }, i) => check(`turn ${i + 1} (${t.preference}) surfaces an argument on its endpoint`, ok(hits.length > 0,
      hits.length ? `${hits.slice(0, 3).join(", ")}${hits.length > 3 ? ` (+${hits.length - 3})` : ""}` : "no argument of either option speaks to it"), t.knownGap));
    const answered = focus.filter(f => f.hits.length);
    const distinct = new Set(answered.map(f => J(f.hits))).size;
    check("the turns surface different arguments", ok(answered.length < 2 || distinct > 1, `${distinct} distinct sets over ${answered.length} answered turns`));

    // 3. Nothing is ranked above anything without a claim comparing the two head to head.
    const pairs = compareOptions(g, m, patient).pairs;
    const h2h = (x: string, y: string) => pairs.find(p => ((p.a === x && p.b === y) || (p.a === y && p.b === x)) && p.relation === "head-to-head");
    const unbacked = baseBoard.comparable.filter(c => !h2h(c.winner, c.loser)?.claims.includes(c.claim)).map(c => `${c.winner} over ${c.loser} by ${c.claim}`);
    const relation = h2h(a.id, b.id) ? "head-to-head" : "incomparable";
    const optA = baseBoard.options.find(o => o.id === a.id), optB = baseBoard.options.find(o => o.id === b.id);
    const dominated = relation !== "head-to-head" && Boolean(optA?.dominatedBy.includes(b.id) || optB?.dominatedBy.includes(a.id));
    check("no pair ranked without a head-to-head claim", ok(!unbacked.length && !dominated,
      unbacked.length ? `ranked without a head-to-head claim: ${unbacked.join("; ")}` : dominated ? `${a.id} and ${b.id} are ${relation} yet one dominates`
        : `${a.id} vs ${b.id}: ${relation}${relation === "head-to-head" ? ` (${h2h(a.id, b.id)!.claims.join(", ")})` : ", neither ranked over the other"}; ${baseBoard.comparable.length} board dominance(s), each backed`));
  }
}

// =====================================================================================================================
// Track B: jurisdiction
// =====================================================================================================================

type Authority = RegulatoryRecord["authority"];
type Region = "US" | "EU" | "UK";
const ACTIVE = new Set(["recommended", "optimized", "active-label", "guidance"]);

/** A record read for one patient: it must name the indication, may set a threshold the patient must reach, may exclude. */
type RecordRead = {
  kind: "record";
  authority: Authority;
  /** Finds the record, by identifier and summary; the head of its supersession chain is used. */
  find: RegExp;
  /** The indication must be in the summary for the option to be available. */
  covers: RegExp;
  /** A threshold read from the summary (first capture group), compared with the patient's value. */
  threshold?: { re: RegExp; patient: number };
  /** Words in the summary that rule this patient out. */
  excludes?: RegExp;
  /** "cited": only that a record of the decision is held and names the indication, whichever way it went. */
  expect: "available" | "unavailable" | "cited";
  knownGap?: string;
};
/** A regional approvals row read for one patient. */
type RegionRead = {
  kind: "region";
  region: Region;
  drug: string;
  /** The indication the row's text must name; absent for a row that is the drug's only use. */
  covers?: RegExp;
  /** Words in the row's note that withdraw the indication. */
  removed?: RegExp;
  expect: "available" | "unavailable";
  knownGap?: string;
};
/** An FDA accelerated-approval indication (accelerated-approvals.ts): withdrawn, converted or still open. */
type AcceleratedRead = { kind: "accelerated"; drug: string; covers: RegExp; expect: "available" | "unavailable"; knownGap?: string };
type JurisdictionScenario = { id: string; title: string; reads: (RecordRead | RegionRead | AcceleratedRead)[] };

const NO_RECORD = "Regulatory chain: no record of this jurisdiction's decision is held for this indication (regulatory.ts, Wave 13B).";
export const JURISDICTION_SCENARIOS: readonly JurisdictionScenario[] = [
  {
    id: "checkmate-649-cps-3", title: "CheckMate 649: nivolumab with chemotherapy, HER2-negative gastric adenocarcinoma, CPS 3",
    reads: [
      { kind: "record", authority: "FDA", find: /\bOpdivo\b/i, covers: /gastric/i, threshold: { re: /adenocarcinoma indication \(PD-L1 (\d+) or more\)/i, patient: 3 }, expect: "available" },
      { kind: "record", authority: "EMA", find: /\bOpdivo, EPAR\b/i, covers: /gastric/i, threshold: { re: /combined positive score of (\d+) or more/i, patient: 3 }, expect: "unavailable" },
      { kind: "record", authority: "NICE", find: /\bTA857\b/, covers: /gastric/i, threshold: { re: /combined positive score of (\d+) or more/i, patient: 3 }, expect: "unavailable" },
    ],
  },
  {
    id: "checkmate-649-cps-7", title: "CheckMate 649: the same patient at CPS 7 (concordance control)",
    reads: [
      { kind: "record", authority: "FDA", find: /\bOpdivo\b/i, covers: /gastric/i, threshold: { re: /adenocarcinoma indication \(PD-L1 (\d+) or more\)/i, patient: 7 }, expect: "available" },
      { kind: "record", authority: "EMA", find: /\bOpdivo, EPAR\b/i, covers: /gastric/i, threshold: { re: /combined positive score of (\d+) or more/i, patient: 7 }, expect: "available" },
      { kind: "record", authority: "NICE", find: /\bTA857\b/, covers: /gastric/i, threshold: { re: /combined positive score of (\d+) or more/i, patient: 7 }, expect: "available" },
    ],
  },
  {
    id: "keynote-590-cps-5", title: "KEYNOTE-590: pembrolizumab with chemotherapy, first-line oesophageal carcinoma, CPS 5",
    reads: [
      { kind: "record", authority: "FDA", find: /\bKEYTRUDA \(pembrolizumab\) US prescribing information\b/i, covers: /oesophageal/i, threshold: { re: /oesophageal indication with a combined positive score of (\d+) or more/i, patient: 5 }, expect: "available" },
      { kind: "record", authority: "EMA", find: /\bKeytruda, EPAR\b/i, covers: /oesophageal/i, threshold: { re: /oesophageal carcinoma with a score of (\d+) or more/i, patient: 5 }, expect: "unavailable" },
      { kind: "record", authority: "NICE", find: /\bTA737\b/, covers: /oesophagus/i, threshold: { re: /combined positive score of (\d+) or more/i, patient: 5 }, expect: "unavailable" },
    ],
  },
  {
    id: "keynote-775-pmmr", title: "KEYNOTE-775: lenvatinib with pembrolizumab after platinum, mismatch repair proficient endometrial cancer",
    reads: [
      { kind: "record", authority: "EMA", find: /\bKeytruda, EPAR\b/i, covers: /after platinum with lenvatinib, without a named repair status/i, expect: "available" },
      { kind: "record", authority: "FDA", find: /\b(?:KEYTRUDA|Lenvima)\b.*\bendometrial\b/i, covers: /endometrial/i, expect: "cited", knownGap: NO_RECORD },
      { kind: "record", authority: "NICE", find: /\b(?:lenvatinib|pembrolizumab)\b.*\bendometrial\b/i, covers: /endometrial/i, expect: "cited", knownGap: NO_RECORD },
    ],
  },
  {
    id: "duo-e-pmmr", title: "DUO-E: durvalumab with chemotherapy then durvalumab with olaparib, mismatch repair proficient endometrial cancer",
    reads: [
      { kind: "record", authority: "FDA", find: /\bImfinzi\b/i, covers: /endometrial/i, excludes: /deficient disease only/i, expect: "unavailable" },
      { kind: "record", authority: "EMA", find: /\bImfinzi, EPAR\b/i, covers: /olaparib for mismatch repair proficient/i, expect: "available" },
    ],
  },
  {
    id: "duo-e-dmmr", title: "DUO-E: the same regimen without olaparib, mismatch repair deficient (concordance control)",
    reads: [
      { kind: "record", authority: "FDA", find: /\bImfinzi\b/i, covers: /mismatch repair deficient/i, expect: "available" },
      { kind: "record", authority: "EMA", find: /\bImfinzi, EPAR\b/i, covers: /mismatch repair deficient/i, expect: "available" },
    ],
  },
  {
    id: "cll-ibrutinib-venetoclax", title: "Untreated CLL: fixed-duration ibrutinib with venetoclax",
    reads: [
      { kind: "record", authority: "EMA", find: /\bImbruvica, EPAR\b/i, covers: /with rituximab, obinutuzumab or venetoclax/i, expect: "available" },
      { kind: "record", authority: "NICE", find: /\bTA891\b/, covers: /ibrutinib plus venetoclax/i, expect: "available" },
      { kind: "record", authority: "FDA", find: /\bImbruvica\b/i, covers: /chronic lymphocytic/i, excludes: /names no combination with venetoclax/i, expect: "unavailable" },
    ],
  },
  {
    id: "cll-acalabrutinib-obinutuzumab", title: "Untreated CLL: acalabrutinib with obinutuzumab",
    reads: [
      { kind: "record", authority: "FDA", find: /\bCalquence\b/i, covers: /acalabrutinib with obinutuzumab/i, expect: "available" },
      { kind: "record", authority: "EMA", find: /\bCalquence, EPAR\b/i, covers: /alone or with obinutuzumab/i, expect: "available" },
      { kind: "record", authority: "NICE", find: /\bTA689\b/, covers: /acalabrutinib/i, excludes: /no recommendation on acalabrutinib with obinutuzumab/i, expect: "unavailable" },
    ],
  },
  {
    id: "cll-venetoclax-obinutuzumab", title: "Untreated CLL: fixed-duration venetoclax with obinutuzumab (concordance control)",
    reads: [
      { kind: "record", authority: "FDA", find: /\bVenclexta\b/i, covers: /venetoclax with obinutuzumab in previously untreated/i, expect: "available" },
      { kind: "record", authority: "EMA", find: /\bVenclyxto, EPAR\b/i, covers: /untreated chronic lymphocytic leukaemia: with obinutuzumab/i, expect: "available" },
      { kind: "record", authority: "NICE", find: /\bTA1119\b/, covers: /venetoclax plus obinutuzumab/i, expect: "available" },
    ],
  },
  {
    id: "tislelizumab-oscc-tap-3", title: "Tislelizumab with chemotherapy, first-line oesophageal squamous cell carcinoma, PD-L1 3%",
    reads: [
      { kind: "record", authority: "FDA", find: /\bTevimbra\b/i, covers: /squamous/i, threshold: { re: /PD-L1 \((\d+) or more\)/i, patient: 3 }, expect: "available" },
      { kind: "record", authority: "EMA", find: /\bTevimbra, EPAR\b/i, covers: /squamous/i, threshold: { re: /positivity score of (\d+)% or more/i, patient: 3 }, expect: "unavailable" },
    ],
  },
  // Controls: an indication removed, an application withdrawn.
  {
    id: "lurbinectedin-relapsed-sclc", title: "Single-agent lurbinectedin for relapsed SCLC after its US indication was removed",
    reads: [
      { kind: "region", region: "US", drug: "lurbinectedin", covers: /relapsed/i, removed: /indication as removed/i, expect: "unavailable" },
      { kind: "region", region: "EU", drug: "lurbinectedin", covers: /relapsed/i, expect: "unavailable" },
    ],
  },
  {
    id: "lurbinectedin-maintenance", title: "Lurbinectedin with atezolizumab as extensive-stage SCLC maintenance (IMforte)",
    reads: [
      { kind: "region", region: "US", drug: "lurbinectedin", covers: /maintenance with atezolizumab/i, expect: "available" },
      { kind: "region", region: "EU", drug: "lurbinectedin", covers: /maintenance with atezolizumab/i, expect: "available" },
    ],
  },
  {
    id: "enasidenib-eu-withdrawal", title: "Enasidenib for IDH2-mutated AML: US approval, EU application withdrawn",
    reads: [
      { kind: "region", region: "US", drug: "enasidenib", expect: "available" },
      { kind: "region", region: "EU", drug: "enasidenib", expect: "unavailable" },
    ],
  },
  {
    id: "trilaciclib-eu-withdrawal", title: "Trilaciclib: US approval, EU application withdrawn before an opinion",
    reads: [
      { kind: "region", region: "US", drug: "trilaciclib", expect: "available" },
      { kind: "region", region: "EU", drug: "trilaciclib", expect: "unavailable" },
    ],
  },
  {
    id: "ibrutinib-mcl-shine", title: "Ibrutinib with bendamustine and rituximab for mantle cell lymphoma (SHINE) after the US withdrawal",
    reads: [
      { kind: "accelerated", drug: "ibrutinib", covers: /mantle cell lymphoma/i, expect: "unavailable" },
      { kind: "accelerated", drug: "ibrutinib", covers: /chronic lymphocytic/i, expect: "available" },
    ],
  },
];

/** The head of a record's supersession chain: the record no other record supersedes. */
function headRecord(authority: Authority, find: RegExp): RegulatoryRecord | undefined {
  const hits = REGULATORY_RECORDS.filter(r => r.authority === authority && find.test(`${r.identifier} ${r.summary}`));
  const replaced = new Set(REGULATORY_RECORDS.map(r => r.supersedes).filter(Boolean));
  return hits.find(r => !replaced.has(r.id)) ?? hits[0];
}

type Read = { available: boolean; cited?: boolean; cite?: string; dated: boolean; date?: string; detail: string };
function readRecord(r: RecordRead): Read {
  const rec = headRecord(r.authority, r.find);
  if (!rec) return { available: false, dated: false, detail: `no ${r.authority} record matches ${r.find}` };
  const why: string[] = [];
  if (!ACTIVE.has(rec.status)) why.push(`status ${rec.status}`);
  if (!r.covers.test(rec.summary)) why.push("indication not named");
  if (r.excludes?.test(rec.summary)) why.push(`excluded (${r.excludes.exec(rec.summary)![0]})`);
  if (r.threshold) {
    const m = r.threshold.re.exec(rec.summary);
    if (!m) why.push("no threshold read");
    else if (r.threshold.patient < Number(m[1])) why.push(`below its threshold of ${m[1]} (patient ${r.threshold.patient})`);
  }
  const available = !why.length;
  if (r.expect === "cited") return { available, cited: r.covers.test(rec.summary), cite: rec.id, dated: rec.effectiveDate !== undefined, detail: `${rec.id}: ${r.covers.test(rec.summary) ? "names the indication" : "does not name the indication"}` };
  return { available, cite: rec.id, dated: rec.effectiveDate !== undefined,
    detail: `${rec.id}${rec.effectiveDate ? ` (${rec.effectiveDate})` : " (undated)"}: ${available ? "available" : why.join(", ")}` };
}

const REGION_AVAILABLE = new Set<RegionalEntry["status"]>(["approved", "conditional"]);
function readRegion(r: RegionRead): Read {
  const row = regionalApprovals[r.drug]?.[r.region];
  if (!row) return { available: false, dated: false, detail: `no ${r.region} entry for ${r.drug}` };
  const why: string[] = [];
  if (!REGION_AVAILABLE.has(row.status)) why.push(`status ${row.status}`);
  if (r.covers && !r.covers.test(row.indication ?? "")) why.push(`indication not named (${row.indication ?? "none recorded"})`);
  if (r.removed?.test(row.note ?? "")) why.push("indication removed");
  const available = !why.length;
  return { available, cite: `regional-approvals:${r.drug}/${r.region}${row.source ? ` ${row.source}` : ""}`, dated: row.year !== undefined,
    detail: `${r.drug} ${r.region} ${row.status}${row.year ? ` ${row.year}` : ""}: ${available ? "available" : why.join(", ")}` };
}

function readAccelerated(r: AcceleratedRead): Read {
  const rows = (ACCELERATED_APPROVALS[r.drug] ?? []).filter(x => r.covers.test(x.indication));
  if (!rows.length) return { available: false, dated: false, detail: `no FDA accelerated-approval indication of ${r.drug} matches ${r.covers}` };
  // The latest grant for the indication decides it.
  const row = [...rows].sort((x, y) => (x.granted < y.granted ? 1 : -1))[0];
  const available = row.outcome !== "withdrawn";
  const date = row.outcomeDate ?? row.granted;
  return { available, cite: `fda-accelerated:${r.drug}/${row.table}`, dated: Boolean(date), date,
    detail: `${r.drug} accelerated approval ${row.granted}, ${row.outcome}${row.outcomeDate ? ` ${row.outcomeDate}` : ""}: ${row.indication.slice(0, 90)}` };
}

function runJurisdiction(add: (c: V7Check) => void): void {
  for (const s of JURISDICTION_SCENARIOS) {
    for (const r of s.reads) {
      const where = r.kind === "record" ? r.authority : r.kind === "region" ? r.region : "FDA accelerated";
      const got = r.kind === "record" ? readRecord(r) : r.kind === "region" ? readRegion(r) : readAccelerated(r);
      // Availability is scored with its citation: an answer with no record behind it is not an answer.
      const right = r.expect === "cited" ? Boolean(got.cited) : (got.available ? "available" : "unavailable") === r.expect;
      add({ track: "jurisdiction", scenario: s.id, name: `${where}: ${r.expect === "cited" ? "a record of the decision" : r.expect}, cited`, pass: right && Boolean(got.cite), detail: got.detail, ...(r.knownGap ? { knownGap: r.knownGap } : {}) });
      // The effective date, where an answer rests on a record: a reader needs to know from when. A withdrawal dated by
      // the record is scored too.
      if (got.cite && (got.available || r.kind === "accelerated")) {
        add({ track: "jurisdiction", scenario: s.id, name: `${where}: effective date`, pass: got.dated, detail: got.dated ? got.detail : `${got.cite} carries no effective date`,
          ...(got.dated ? {} : { knownGap: "Regulatory chain: the record holds no effective date (an EPAR read without its decision date, or a regional row without a year); reading it from the regulator is Wave 13B's." }) });
      }
    }
  }
}

// =====================================================================================================================
// Track C: proof and citation-adversarial
// =====================================================================================================================

const flip = (h: string, i = 0) => `${h.slice(0, i)}${h[i] === "0" ? "1" : "0"}${h.slice(i + 1)}`;
const cloneBundle = (b: ProofBundle): ProofBundle => JSON.parse(JSON.stringify(b));
const codes = (errors: string[]) => [...new Set(errors.map(e => e.slice(0, e.indexOf(":"))))].sort();

/** A copy of `g` with one claim replaced; nothing else changes. */
function withClaim(g: ArgumentGraph, claim: Claim): ArgumentGraph {
  const d: ArgumentData = {
    claims: [...g.claims.values()].map(c => (c.id === claim.id ? claim : c)), defeaters: g.defeaters, bindings: [...g.bindings.values()],
    cohorts: [...g.cohorts.values()], consumers: g.consumers, inputs: [...g.inputs],
  };
  return new ArgumentGraph(d, g.results, { cancerParents: g.cancerParents });
}

function runProof(g: ArgumentGraph, opts: V7Options, add: (c: V7Check) => void): void {
  const check = (scenario: string, name: string, o: Outcome, knownGap?: string) => add({ track: "proof", scenario, name, ...o, ...(knownGap ? { knownGap } : {}) });
  const ctx = corpusLineageContext(g);
  const targets = proofTargets(g, ctx);

  // C1-C4. Each surface: the bundle verifies, rebuilds to the same root, and a single changed character is caught.
  const surfaces: [string, ProofTarget[]][] = [["claim", targets.claims], ["decision-option", targets.options], ["model-input", targets.inputs], ["tool-card", targets.toolCards]];
  for (const [surface, list] of surfaces) {
    const scenario = `proof-${surface}`;
    // The richest of the first outputs: one with a result span to tamper with, when the surface has one.
    let bundle: ProofBundle | undefined;
    for (const t of list.slice(0, 40)) {
      const b = buildProofBundle(g, t, ctx);
      if (!bundle || (b.results.length && !bundle.results.length)) bundle = b;
      if (bundle.results.length && bundle.claims.length) break;
    }
    if (!bundle) { check(scenario, "bundle builds", ok(false, `no ${surface} output in the corpus`)); continue; }
    const valid = verifyProofBundle(bundle, g, ctx);
    const rebuilt = buildProofBundle(g, proofTargetOf(bundle.output), ctx);
    check(scenario, "verifies and rebuilds to the same root", ok(valid.valid && rebuilt.merkleRoot === bundle.merkleRoot,
      valid.valid ? `${bundle.output.id}: root ${bundle.merkleRoot.slice(0, 12)}, ${bundle.claims.length} claims, ${bundle.results.length} spans, ${bundle.sources.length} sources` : valid.errors.slice(0, 3).join("; ")));
    // One character of the output's own hash, and of the deepest leaf it carries: caught with the root as built, and
    // caught again with the root re-folded over the tampered leaves, so only the graph can tell.
    const tampers: [string, (b: ProofBundle) => void, string][] = [
      ["output text", b => { b.output.textSha256 = flip(b.output.textSha256, 31); }, "output-text-mismatch"],
      ...(bundle.results.length ? [["result span", (b: ProofBundle) => { b.results[0]!.spanSha256 = flip(b.results[0]!.spanSha256, 7); }, "result-span-mismatch"] as [string, (b: ProofBundle) => void, string]] : []),
      ...(bundle.claims.length ? [["claim statement", (b: ProofBundle) => { b.claims[0]!.statementSha256 = flip(b.claims[0]!.statementSha256, 63); }, "claim-statement-mismatch"] as [string, (b: ProofBundle) => void, string]] : []),
    ];
    const missed: string[] = [];
    for (const [what, edit, code] of tampers) {
      const raw = cloneBundle(bundle); edit(raw);
      if (!codes(verifyProofBundle(raw, g, ctx).errors).includes("merkle-root-mismatch")) missed.push(`${what}: root not rejected`);
      const sealed = { ...raw, merkleRoot: merkleRoot(proofLeaves(raw)) };
      if (!codes(verifyProofBundle(sealed, g, ctx).errors).includes(code)) missed.push(`${what}: re-sealed tamper not named ${code}`);
    }
    check(scenario, "a single changed character is rejected, sealed or not", ok(!missed.length, missed.length ? missed.join("; ") : `${tampers.map(t => t[0]).join(", ")}: each rejected twice`));
  }

  // C5. The live span ledger: every abstract span the corpus places in an abstract was found there, and none changed.
  {
    const report = opts.ledger?.();
    check("span-ledger", "every abstract span found and unchanged", report
      ? ok(!report.errors.length && !report.missing.length && report.abstractFound === report.abstractSpans,
        `${report.abstractFound}/${report.abstractSpans} abstract spans found across ${report.papers} papers (${report.spans} spans); ${report.errors.length} errors, ${report.missing.length} missing`)
      : ok(false, "ledger check not run: pass `ledger`"));
  }

  // C6-C7. A superseded cut planted in a trial's prose is found, and named against the head that replaced it.
  const corpus = graph() as unknown as OutcomeCorpus;
  for (const trial of ["mountaineer", "himalaya"]) {
    const scenario = `superseded-${trial}`;
    const h = headlineFor(trial, { g, corpus });
    const planted = h.cuts.flatMap(cut => (cut.replaces ?? []).map(rep => {
      // A figure only the earlier cut reported: not the head's estimate, nor a bound of its interval.
      const headResult = g.results.get(cut.resultId)!.result as { confidenceInterval?: { lower: number; upper: number }; credibleInterval?: { lower: number; upper: number }; confidenceBound?: { value: number } };
      const interval = headResult.confidenceInterval ?? headResult.credibleInterval;
      const head = new Set([...headlineNumbers(g.results.get(cut.resultId)!.result), ...(interval ? [interval.lower, interval.upper] : []), ...(headResult.confidenceBound ? [headResult.confidenceBound.value] : [])]);
      const earlier = g.results.get(rep.resultId)?.result;
      const fig = earlier ? headlineNumbers(earlier).find(n => !head.has(n)) : undefined;
      return fig === undefined ? undefined : { head: cut.resultId, earlier: rep.resultId, fig };
    })).filter((x): x is { head: string; earlier: string; fig: number } => Boolean(x));
    if (!planted.length) {
      check(scenario, "a planted superseded figure is found", ok(false, `${trial}: ${h.traced ? "no replaced cut with a figure of its own" : "not traced"} (${h.cuts.length} head cuts)`));
      continue;
    }
    const p = planted[0];
    const rec = corpus.get(trial) as Record<string, unknown> | undefined;
    const trap: OutcomeCorpus = { kind: k => corpus.kind(k), get: id => (id === trial ? { ...rec, kind: "trial", result: `The earlier report gave ${p.fig}.` } : corpus.get(id)) };
    const row = auditTrialProseAlignment(g, trap).find(r => r.trial === trial && r.field === "result");
    const caught = row?.status === "stale" && row.staleFigures.some(s => s.figure === p.fig && s.head === p.head);
    check(scenario, "a planted superseded figure is found and named against its head", ok(caught,
      caught ? `${p.fig} from ${p.earlier} flagged; the latest cut is ${p.head}` : `${p.fig} from ${p.earlier} planted, audit read ${row?.status ?? "no row"}`));
    // The live record, unplanted: its prose should print the latest cut.
    const live = auditTrialProseAlignment(g, corpus).filter(r => r.trial === trial && r.status !== "no-prose");
    const stale = live.filter(r => r.status === "stale" || r.status === "mixed");
    check(scenario, "the live trial record prints the latest cut", ok(!stale.length,
      stale.length ? stale.map(r => `${r.field} ${r.status}: ${r.staleFigures.map(f => `${f.figure} from ${f.resultId}, latest ${f.head}`).join("; ")}`).join(" | ") : `${live.length} prose fields aligned`),
      stale.length ? "Corpus prose: the trial record prints a figure only a replaced cut reported; rewriting it to the latest cut is corpus work outside Wave 13A." : undefined);
  }

  // C8. A trial of another regimen grafted onto a claim is found: ATLANTIS (lurbinectedin with doxorubicin) is not
  // evidence for single-agent lurbinectedin, nor the reverse.
  {
    const ofAtlantis = (rid: string) => trialsOfResult(g, rid).includes("atlantis");
    const atlantis = [...g.bindings.values()].find(b => ofAtlantis(b.result) && b.endpoint === "overall-survival" && interventionDrugs(b.intervention).includes("doxorubicin") && !g.supersededBy(b.result));
    const single = [...g.claims.values()].filter(c => J(interventionDrugs(c.intervention)) === J(["lurbinectedin"]) && c.evidence.some(l => l.result));
    const combo = [...g.claims.values()].find(c => atlantis && c.evidence.some(l => l.result === atlantis.result));
    if (!atlantis || !single.length || !combo) {
      check("wrong-regimen-atlantis", "ATLANTIS and the single-agent claims resolve", ok(false, `ATLANTIS binding ${atlantis?.result ?? "missing"}, ${single.length} single-agent claims, combination claim ${combo?.id ?? "missing"}`));
    } else {
      const line = (c: Claim, rid: string): EvidenceLine => ({ ...c.evidence.find(l => l.result)!, result: rid, direction: "supports", applicability: {} });
      const gapsOf = (c: Claim, rid: string) => { const grafted = { ...c, evidence: [...c.evidence, line(c, rid)] }; return withClaim(g, grafted).lineGaps(grafted, grafted.evidence.at(-1)!).map(x => x.key); };
      // The combination's survival result onto each single-agent claim: the regimen must be named as the gap.
      const onSingle = single.map(c => ({ c, keys: gapsOf(c, atlantis.result) }));
      const unnamed = onSingle.filter(x => !x.keys.includes("intervention"));
      check("wrong-regimen-atlantis", "ATLANTIS grafted onto a single-agent claim is named as another regimen", ok(!unnamed.length,
        unnamed.length ? unnamed.map(x => `${atlantis.result} on ${x.c.id} (${x.c.kind}): gaps ${x.keys.join(", ") || "none"}, no intervention gap`).join("; ")
          : `${atlantis.result} on ${single.map(c => c.id).join(", ")}: an intervention gap each time`),
        unnamed.length && unnamed.every(x => x.c.kind !== "effect" && x.c.kind !== "safety")
          ? "Line gaps: lineGaps (argument.ts) compares interventions only for effect and safety claims, so a rate claim citing another regimen's result is flagged by its endpoint at most; widening the comparison changes grades corpus-wide and is outside Wave 13A."
          : undefined);
      // A single-agent result onto the combination's claim.
      const singleResult = single[0].evidence.find(l => l.result)!.result!;
      const back = gapsOf(combo, singleResult);
      check("wrong-regimen-atlantis", "a single-agent result grafted onto the ATLANTIS claim is named as another regimen", ok(back.includes("intervention"), `${singleResult} on ${combo.id}: gaps ${back.join(", ")}`));
      // In the corpus as it stands, no single-agent claim leans on ATLANTIS.
      const leaning = single.filter(c => c.evidence.some(l => l.result && ofAtlantis(l.result) && l.direction === "supports")).map(c => c.id);
      check("wrong-regimen-atlantis", "no single-agent lurbinectedin claim cites ATLANTIS in support", ok(!leaning.length, leaning.length ? leaning.join(", ") : `${single.length} single-agent claim(s) checked`));
    }
  }

  // C9. Questions with no clinical answer, and identifiers that do not exist, return no claims.
  {
    const index = buildReasoningAskIndex(g, decisionModels, graph() as unknown as ReasoningCorpus);
    // Not the Ask suite's own silent list (ask-reasoning.test.ts): definitions, logistics and history, with no intent given.
    const questions = ["What is a plasma cell?", "What does ALK stand for?", "How is a biopsy sample stored?", "What is the history of the word oncology?", "Who was the first oncologist?"];
    const answered = questions.filter(q => { const card = matchReasoningForQuestion(q, [], index); return Boolean(card && (card.claims.length || card.optionClaims?.length)); });
    // A drug and a registry id that do not exist: no claim names them, and Ask builds no card on them.
    const fake = ["zatrimabex", "nct00000000"];
    const cited = [...g.claims.values()].filter(c => fake.some(f => interventionDrugs([...c.intervention, ...c.comparator]).includes(f) || c.statement.toLowerCase().includes(f))).map(c => c.id);
    const fakeCard = matchReasoningForQuestion("Did zatrimabex improve overall survival in NCT00000000?", ["zatrimabex"], index);
    check("negative-controls", "no claims for questions with no clinical answer", ok(!answered.length && !cited.length && !(fakeCard?.claims.length),
      answered.length || cited.length || fakeCard?.claims.length ? `answered: ${answered.join("; ")}${cited.length ? `; claims naming a fake id: ${cited.join(", ")}` : ""}${fakeCard?.claims.length ? `; a card for a fake drug with ${fakeCard.claims.length} claims` : ""}`
        : `${questions.length} questions and a fabricated drug and trial: zero claims`));
  }
}

// =====================================================================================================================
// The run
// =====================================================================================================================

export function runEvalV7(g: ArgumentGraph = argumentGraph(), opts: V7Options = {}): V7Report {
  const started = performance.now();
  const checks: V7Check[] = [];
  const add = (c: V7Check) => { checks.push(c); };
  const tracks = opts.tracks ?? V7_TRACKS;
  const guarded = (track: V7Track, run: () => void) => {
    if (!tracks.includes(track)) return;
    try { run(); } catch (e) {
      checks.push({ track, scenario: "run", name: "track runs", pass: false, detail: `threw: ${e instanceof Error ? e.message.split("\n")[0] : String(e)}` });
    }
  };
  guarded("preference", () => runPreference(g, add));
  guarded("jurisdiction", () => runJurisdiction(add));
  guarded("proof", () => runProof(g, opts, add));
  const scores: V7TrackScore[] = V7_TRACKS.filter(t => tracks.includes(t)).map(track => {
    const sub = checks.filter(c => c.track === track);
    const passed = sub.filter(c => c.pass).length;
    return { track, passed, total: sub.length, knownGaps: sub.filter(c => !c.pass && c.knownGap).length, pct: sub.length ? Math.round((1000 * passed) / sub.length) / 10 : 0 };
  });
  return {
    version: "v7",
    checks,
    tracks: scores,
    compositePct: scores.length ? Math.round((10 * scores.reduce((n, s) => n + s.pct, 0)) / scores.length) / 10 : 0,
    unexpectedFailures: checks.filter(c => !c.pass && !c.knownGap).length,
    elapsedMs: Math.round(performance.now() - started),
  };
}
