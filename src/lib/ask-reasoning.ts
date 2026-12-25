/**
 * Ask OnCo's structured reasoning layer: what the argument graph (src/lib/reasoning) says about the drugs, trials and
 * cancers a question names, shown beside the rule-built answer and never in place of it.
 *
 * The graph itself never reaches the browser. `src/lib/reasoning/ask-reasoning-build.ts` distils it, on the server or
 * at build time, into a `ReasoningAskIndex`: claims with their computed GRADE tier, the downgrades that reached it,
 * open defeaters, the latest data cut and ongoing registry trials; every pair of options in every decision model with
 * the verdict on whether any claim compares them head to head; and the lookup terms for matching a question. This file
 * holds the matcher, types and small set of indication decisions shared with the approval template. It stays
 * browser-safe and imports nothing at run time.
 *
 * The matcher is built to say nothing rather than say something doubtful. It fires only on a named trial, on two named
 * drugs, or on one named drug that the claim itself gives, together with a named cancer and a word that says what is
 * being asked of the evidence (an endpoint, a setting, a population, a further word the claim shares); a question about
 * definitions, approvals, cost, people, companies or journals is never matched. A claim restricted to one phase of
 * treatment is not shown for a question about another: a metastatic claim never answers a question about early disease,
 * pregnancy or fertility, a residual-disease claim never answers one about pathologic complete response or the
 * neoadjuvant backbone, and a pair of options from two phases is not a choice between them unless the question asks
 * about a sequence. The same holds for the people: a question that names a stratum ("below 1% PD-L1", "nonsquamous",
 * "older") gets no claim restricted to another; one that names none is answered by the result for the whole trial
 * rather than a subgroup of it, and by the better-supported of two contradictory strata of one trial, with what was set
 * aside listed in `otherPopulations` so that nothing is hidden, only not asked. Names are matched on whole tokens
 * (`imid` can never match inside `pyrimidine`), longest name first, so `trastuzumab emtansine` is one drug and not
 * `trastuzumab` followed by a stray word.
 */

export type ReasoningTier = "high" | "moderate" | "low" | "very-low" | "untested";
export type ReasoningKind = "effect" | "absence" | "safety" | "rate" | "prognosis" | "translation";

/** One step of a claim's GRADE ledger that lowered it or is still open. */
export type ReasoningDowngrade = { domain: string; steps: number; reason: string; status?: "open" | "residual" };
export type ReasoningDefeater = { id: string; statement: string };

export type ReasoningClaim = {
  id: string;
  /** Corpus cancer id the claim speaks for (`breast-cancer`, `nsclc`). */
  cancer: string;
  /** Receptor groups the claim is restricted to, when it is. */
  receptor?: string[];
  /** Phases of treatment the claim is restricted to (adjuvant, metastatic first line), when it is. */
  phase?: string[];
  /** Corpus drug ids the claim names: its interventions and comparators, and the drugs its statement mentions. */
  drugs: string[];
  /** The drugs the claim itself gives or compares, when that is fewer than `drugs` (the rest are only mentioned in its statement). */
  core?: string[];
  /**
   * Procedures, radiotherapy, monitoring and biomarker topics the claim is about (`nipple-sparing-mastectomy`, `ctdna`),
   * from its interventions that are not drugs and the topic names in its statement. Absent on an index built before it existed.
   */
  topics?: string[];
  /**
   * The population strata the claim is restricted to, by dimension (`pdl1TumourCells: ["below-1"]`, `nsclcHistology:
   * ["non-squamous"]`): every dimension of its situation except the cancer, the phase and the receptor group, which have
   * their own fields. A dimension a claim does not list is one it does not restrict. Absent on an index built before it existed.
   */
  strata?: Record<string, string[]>;
  /** Evidence lines the claim rests on: a tie-break between claims of one trial. */
  lines: number;
  /** A decision option cites this claim as an argument or an uncertainty. */
  modelCited?: true;
  /** Corpus trial ids whose results the claim cites. */
  trials: string[];
  kind: ReasoningKind;
  statement: string;
  tier: ReasoningTier;
  /** The ledger entries that lowered the tier, or are open; a claim with none has nothing to show. */
  downgrades: ReasoningDowngrade[];
  /** Stated defeaters still open on the claim or on a claim it rests on. */
  openDefeaters: ReasoningDefeater[];
  /** Doubts the program found itself that nobody has answered or accepted. */
  openDoubts: number;
  /** Independent cohorts behind the supporting lines. */
  cohorts: number;
  /** The newest cut of the results the claim cites that replaced earlier cuts (see `supersessions`), and the paper of every newest cut. */
  heads: string[];
  headPmids: string[];
  /** Absence claims that name a drug this claim gives, from the options that cite it: questions the evidence leaves open. */
  openQuestions: string[];
  /** Ongoing ClinicalTrials.gov ids from the claim's own searches and from its open questions. */
  ongoingTrials: string[];
  /** For an absence claim: where it looked, when, and how many records came back. */
  searches?: Array<{ registry: string; on: string; found: number }>;
  endpoints: string[];
  /** Set only when the claim cites a result that a later cut has replaced. */
  supersededNote?: string;
};

export type ReasoningComparison = {
  /** The decision model; its title is `names[modelId]`. */
  modelId: string;
  cancer: string;
  receptor?: string[];
  phase?: string[];
  /** The drugs each side gives, as corpus ids, and the option labels the model uses. */
  drugsA: string[];
  drugsB: string[];
  labelA: string;
  labelB: string;
  /** head-to-head: an effect claim compares one side's interventions with the other's. incomparable: none does. */
  relation: "head-to-head" | "incomparable";
  headToHeadClaims: string[];
  /** The model declares the two sides exclusive, or one requires the other to come first. */
  conflicts: boolean;
  /** Claims recording that no trial has tested the two together or one after the other. */
  untestedWarning?: { claims: string[] };
  /** Set when the two options apply in different phases of treatment (adjuvant against first-line): a sequence, not a choice. */
  crossPhase?: true;
  /** Claims that measured harms of the two given together. */
  safetyClaims?: string[];
};

export type ReasoningSupersession = {
  trialId: string;
  headResultId: string;
  headPmid: string;
  headYear?: number;
  earlierCount: number;
  headline: string;
};

/** One headline result of a trial at its latest data cut (src/lib/reasoning/trial-outcomes.ts). */
export type ReasoningOutcomeCut = {
  endpoint: string;
  /** The figure as the result holds it: "HR 0.52 (95% CI 0.39 to 0.71)". */
  figure: string;
  pmid: string;
  year?: number;
  doi?: string;
  /** The earlier cuts this one replaced, nearest first, as "HR 0.49 (95.03% CI 0.34 to 0.7), 2023". */
  replaces?: string[];
};
export type ReasoningTrialOutcome = {
  cuts: ReasoningOutcomeCut[];
  /** Figures the trial record's own summary still prints from a replaced cut, with the index in `cuts` of the cut that replaced it. */
  stale?: Array<{ figure: number; year?: number; head: number }>;
};

/**
 * A lookup term: normalised phrase, what it names, the id, and for a trial name written as one lower-case word, how
 * strongly to trust it (1: a coined name such as olympia; 2: an ordinary English word such as idea) and its spelling.
 */
export type ReasoningTerm = [phrase: string, kind: "drug" | "trial" | "cancer" | "class" | "topic", id: string, weak?: 1 | 2 | 3, spelling?: string];

/** The id of every cancer the graph does not model: a term for it says "some other cancer" and nothing more. */
export const OTHER_CANCER = "~";

export type ReasoningAskIndex = {
  version: 1;
  built?: string;
  terms: ReasoningTerm[];
  /** Display names for every drug, trial and cancer id the index mentions, and the title of every decision model. */
  names: Record<string, string>;
  /** Drug classes (technologies) and the drug ids in each. */
  classes: Record<string, string[]>;
  /**
   * The cancers whose claims carry each topic, grouped under a shared parent when it also has evidence.
   * A topic whose claims all sit in one cancer family names that cancer when a
   * question names the topic and no cancer ("can axillary dissection be omitted"). Absent on an index built before it existed.
   */
  topicCancers?: Record<string, string[]>;
  claims: ReasoningClaim[];
  comparisons: ReasoningComparison[];
  supersessions: ReasoningSupersession[];
  /** Trials whose headline result a later data cut replaced, by corpus trial id. Absent from an index built before it existed. */
  outcomes?: Record<string, ReasoningTrialOutcome>;
};

/** What the question matched, and what the graph says about it. */
export type ReasoningCard = {
  /** latest-cut: Ask named a trial the claims do not reach, and the card shows only its headline result at the latest cut. */
  basis: "comparison" | "standing" | "absence" | "latest-cut";
  matched: { drugs: string[]; trials: string[]; cancers: string[]; topics?: string[] };
  /** Display names for every id in the card. */
  names: Record<string, string>;
  claims: ReasoningClaim[];
  /** Absence claims the shown claims leave open, and what the registries held when they were written. */
  questions: ReasoningClaim[];
  comparison?: ReasoningComparison;
  /**
   * When no claim compares the two sides, the strongest claim about each side on its own, in the comparison's setting:
   * evidence for each option from separate trials, shown as such and never as a comparison.
   */
  optionClaims?: ReasoningClaim[];
  /** The same drugs compared in other decision models (another setting). */
  otherComparisons?: ReasoningComparison[];
  /**
   * Claims of the trials the card is about that speak to another population or another phase than the question did: a
   * subgroup of a result already shown, a stratum with weaker evidence than a sibling one, a later phase of the same
   * trial. They are set aside from `claims` so that a card never answers a question about one population with the
   * result for another; a renderer may list them as "other populations in this trial".
   */
  otherPopulations?: ReasoningClaim[];
  openDefeaters: ReasoningDefeater[];
  ongoingTrials: string[];
  supersessionNote?: string;
  /**
   * The headline result at its latest cut of each trial the card is about whose result a later cut replaced, and, when
   * OnCo's own summary of the trial still prints an earlier cut's figure, the sentence that says so.
   */
  outcomes?: Array<ReasoningTrialOutcome & { trialId: string; updatedNote?: string }>;
};

export const REASONING_INDEX_URL = "/api/v1/ask-reasoning.json";

/**
 * The small part of the regulatory chain Ask needs even without the optional evidence index.
 * These are shared fields of the records in data/reasoning/regulatory.ts. The full registry
 * (including all practice quotations) stays server-side. Scope is explicit because several
 * unrelated FDA decisions can share both a URL and an affectedClaims list.
 */
export const ASK_INDICATIONS = {
  "fda-opdivo-sclc-withdrawn-2020-12-29": {
    drug: "nivolumab", cancer: "sclc",
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2020-12-29",
      url: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals",
      summary: "The FDA lists the withdrawal of accelerated approval for nivolumab (Opdivo) for metastatic small cell lung cancer (SCLC) that progressed after platinum-based chemotherapy and at least one other line of treatment." },
  },
  "fda-tecentriq-tnbc-withdrawn-2021-10-06": {
    drug: "atezolizumab", cancer: "tnbc-metastatic", partners: ["nab-paclitaxel"],
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2021-10-06",
      url: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals",
      summary: "The FDA lists the withdrawal of accelerated approval for atezolizumab (Tecentriq) with nab-paclitaxel for PD-L1-positive triple-negative breast cancer that is unresectable and locally advanced or metastatic." },
  },
  "fda-trodelvy-urothelial-withdrawn-2024-11-22": {
    drug: "sacituzumab-govitecan", cancer: "urothelial",
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2024-11-22",
      url: "https://www.fda.gov/drugs/cancer-approvals/fda-grants-accelerated-approval-sacituzumab-govitecan-advanced-urothelial-cancer",
      summary: "The FDA withdrew accelerated approval of sacituzumab govitecan (Trodelvy) for adults with locally advanced or metastatic urothelial cancer previously treated with platinum chemotherapy and a PD-1 or PD-L1 inhibitor." },
  },
  "fda-zepzelca-relapse-withdrawn-2026-09-30": {
    drug: "lurbinectedin", cancer: "sclc",
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2026-09-30",
      url: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals",
      summary: "The FDA withdrew the accelerated approval of single-agent lurbinectedin for metastatic small-cell lung cancer progressing on or after platinum chemotherapy." },
  },
  "fda-adagrasib-cetuximab-2024-06-21": {
    drug: "adagrasib", cancer: "colorectal", partners: ["cetuximab"],
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2026-09-01",
      url: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals",
      summary: "The FDA lists the withdrawal of accelerated approval for adagrasib with cetuximab in previously treated KRAS G12C-mutated locally advanced or metastatic colorectal cancer (withdrawn 1 September 2026)." },
  },
  "fda-zepzelca-label-2026-09-30": {
    drug: "lurbinectedin", cancer: "extensive-stage-sclc",
    decision: { authority: "FDA", status: "active-label", effectiveDate: "2026-09-30",
      url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=632bb50c-3bcb-4c85-9056-fc33410550ae",
      summary: "The US label retains maintenance with atezolizumab for adults with extensive-stage disease without progression after induction with atezolizumab, carboplatin and etoposide." },
  },
  "fda-imbruvica-label-2025-10-21": {
    drug: "ibrutinib", cancer: "cll",
    // The full label summary also covers Waldenström's and a separate combination question.
    indication: "Ibrutinib is FDA approved for adults with chronic lymphocytic leukaemia (CLL) or small lymphocytic lymphoma (SLL), including those with a 17p deletion.",
    decision: { authority: "FDA", status: "active-label", effectiveDate: "2025-10-21",
      url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0dfd0279-ff17-4ea9-89be-9803c71bab44" },
  },
  "fda-ibrutinib-2023-05-18": {
    drug: "ibrutinib", cancer: "mantle-cell-lymphoma",
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2023-05-18",
      url: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals",
      summary: "The FDA lists the withdrawal of the accelerated ibrutinib indication for previously treated mantle cell lymphoma. This indication did not cover first-line treatment." },
  },
  "fda-ibrutinib-mzl-2023-05-18": {
    drug: "ibrutinib", cancer: "marginal-zone-lymphoma",
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2023-05-18",
      url: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals",
      summary: "The FDA lists the withdrawal of accelerated approval for ibrutinib in marginal zone lymphoma. It covered adults who needed systemic therapy and had received at least one prior anti-CD20 treatment." },
  },
  "fda-blenrep-label-2025-10-23": {
    drug: "belantamab-mafodotin", cancer: "multiple-myeloma",
    partners: ["bortezomib", "dexamethasone"],
    alternative: { drug: "pomalidomide", text: "This US approval does not cover belantamab mafodotin with pomalidomide and dexamethasone." },
    decision: { authority: "FDA", status: "active-label", effectiveDate: "2025-10-23",
      url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=aef7c34c-fef8-407c-99c0-a68aded53c60",
      summary: "The US label covers belantamab mafodotin with bortezomib and dexamethasone for adults with relapsed or refractory multiple myeloma after at least two lines including a proteasome inhibitor and an immunomodulatory drug." },
  },
  "ema-vorinostat-msd-withdrawn-2009-02-13": {
    drug: "vorinostat", cancer: "cutaneous-t-cell-lymphoma",
    decision: { authority: "EMA", status: "withdrawn", effectiveDate: "2009-02-13",
      url: "https://www.ema.europa.eu/en/medicines/human/EPAR/vorinostat-msd",
      summary: "Merck Sharp & Dohme withdrew its EU application for vorinostat for advanced cutaneous T-cell lymphoma on 13 February 2009." },
  },
  "fda-romidepsin-ptcl-withdrawn-2021-07-30": {
    drug: "romidepsin", cancer: "peripheral-t-cell-lymphoma",
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2021-07-30",
      url: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals",
      summary: "The accelerated approval of romidepsin for peripheral T-cell lymphoma after at least one prior therapy, given on 16 June 2011, was withdrawn on 30 July 2021." },
  },
  "fda-daunoxome-withdrawn-2021-12-01": {
    drug: "liposomal-daunorubicin", cancer: "kaposi-sarcoma",
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2021-12-01",
      url: "https://www.federalregister.gov/documents/2021/11/01/2021-23729/allergan-sales-llc-et-al-withdrawal-of-approval-of-18-new-drug-applications",
      summary: "The FDA withdrew US approval of DaunoXome at the applicant’s request after the product was no longer marketed." },
  },
  "ema-paxene-withdrawn-2010-03-01": {
    drug: "paclitaxel", cancer: "kaposi-sarcoma",
    decision: { authority: "EMA", status: "withdrawn", effectiveDate: "2010-03-01",
      url: "https://www.ema.europa.eu/en/medicines/human/EPAR/paxene",
      summary: "The EU authorisation for Paxene covered advanced AIDS-related Kaposi’s sarcoma after failure of a liposomal anthracycline. Its holder withdrew this paclitaxel product for commercial reasons from 1 March 2010." },
  },
  "ema-panretin-withdrawn-2021-01-01": {
    drug: "alitretinoin", cancer: "kaposi-sarcoma",
    decision: { authority: "EMA", status: "withdrawn", effectiveDate: "2021-01-01",
      url: "https://www.ema.europa.eu/en/medicines/human/EPAR/panretin",
      summary: "The EU withdrew the authorisation for Panretin, a treatment for skin lesions in AIDS-related Kaposi’s sarcoma, on 1 January 2021 at the holder’s request for commercial reasons." },
  },
  "ema-lartruvo-revoked-2019-07-22": {
    drug: "olaratumab", cancer: "sarcoma",
    decision: { authority: "EMA", status: "withdrawn", effectiveDate: "2019-07-22",
      url: "https://www.ema.europa.eu/en/medicines/human/EPAR/lartruvo",
      summary: "The European Commission revoked the authorisation for olaratumab with doxorubicin for advanced soft tissue sarcoma." },
  },
  "ema-gavreto-thyroid-withdrawn-2022-11-03": {
    drug: "pralsetinib", cancer: "thyroid",
    decision: { authority: "EMA", status: "withdrawn", effectiveDate: "2022-11-03",
      url: "https://www.ema.europa.eu/en/medicines/human/variation/gavreto",
      summary: "The company withdrew its EU application for pralsetinib in advanced RET-mutant medullary or RET fusion-positive thyroid cancer. It had sought use from age 12 after prior treatment other than a RET inhibitor." },
  },
  "fda-gavreto-mtc-withdrawn-2023-07-20": {
    drug: "pralsetinib", cancer: "medullary-thyroid-cancer",
    decision: { authority: "FDA", status: "withdrawn", effectiveDate: "2023-07-20",
      url: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2023/213721Orig1s014ltr.pdf",
      summary: "The FDA confirmed withdrawal of the pralsetinib indication for advanced or metastatic RET-mutant medullary thyroid cancer." },
  },
  "fda-gavreto-label-2026-11-19": {
    drug: "pralsetinib", cancer: "thyroid",
    decision: { authority: "FDA", status: "active-label", effectiveDate: "2026-11-19",
      url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=16edd46e-28b8-f06d-e063-6394a90ae31b",
      summary: "The US label retains accelerated approval of pralsetinib from age 12 for advanced or metastatic RET fusion-positive thyroid cancer requiring systemic treatment. If radioactive iodine is appropriate, the cancer must be resistant to it." },
  },
  "ema-grastofil-withdrawn-2025-01-13": {
    drug: "filgrastim", cancer: "cancer-of-unknown-primary",
    decision: { authority: "EMA", status: "withdrawn", effectiveDate: "2025-01-13",
      url: "https://www.ema.europa.eu/en/medicines/human/EPAR/grastofil",
      summary: "The European Commission withdrew the EU authorisation for Grastofil at the holder’s request for commercial reasons." },
  },
} as const;

/** Questions of these kinds are about a record, not about evidence; the reasoning card stays out of them. */
const SKIP_INTENTS = new Set(["define", "approval", "regional-approvals", "mechanism", "who", "investors", "companies", "roadmap", "journals", "cost"]);

/** The most claims, and the most other settings, one card shows. */
export const CARD_CLAIMS = 3;
const CARD_SETTINGS = 2;

/* ------------------------------------------------------------------ text */

/**
 * Lower case, `+` after a word read as "positive" (`HER2+`), everything that is not a letter or digit as a space.
 * Both the question and every lookup term pass through here, so a hyphen, a slash or a capital never decides a match.
 */
export function normalise(text: string): string {
  const lower = text.toLowerCase();
  const expanded = lower.indexOf("+") !== -1 ? lower.replace(/(\w)\+/g, "$1 positive ") : lower;
  return expanded.replace(/[^a-z0-9]+/g, " ").trim();
}
export const tokensOf = (text: string): string[] => { const n = normalise(text); return n ? n.split(" ") : []; };

const STOP = new Set(("a an and are as at be been being by can could did do does for from had has have how i in is it its of on or should that the there this to was were what when where which who why will with without would " +
  "about after any before between compared compare comparison effect evidence found give given if into more most no not other over than then they trial trials study studies versus vs whether you your " +
  "cancer cancers patient patients people treatment treated treating therapy therapies drug drugs result results data outcome outcomes").split(" "));

/** A light stem for matching what a question says with what a claim says: node, nodes and nodal are one word; reduce, reduced and reduction are one. */
const stem = (t: string): string => {
  let w = singular(t);
  for (const suffix of ["ation", "ing", "ed", "al", "ion", "e"]) if (w.length - suffix.length >= 3 && w.endsWith(suffix)) { w = w.slice(0, -suffix.length); break; }
  return w;
};
const singular = (t: string) => (t.length > 4 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t);

type PreparedTerm = { tokens: string[]; kind: ReasoningTerm[1]; id: string; weak: 0 | 1 | 2 | 3; spelling?: string };
type Prepared = {
  terms: Array<PreparedTerm>;
  termsByFirst: Map<string, number[]>;
  /** Procedure, modality and biomarker topics, scanned on their own so a topic never hides a drug or a cancer. */
  topicTerms: Array<PreparedTerm>;
  topicTermsByFirst: Map<string, number[]>;
  vocab: Map<string, ReasoningTerm[1]>;
  claimTokens: Map<string, Set<string>>;
  /** Each claim's tokens, stemmed, and every word of every lookup term: what a named study must be found in. */
  stems: Map<string, Set<string>>;
  termWords: Set<string>;
  byId: Map<string, ReasoningClaim>;
  byCancer: Map<string, ReasoningClaim[]>;
  byTrial: Map<string, ReasoningClaim[]>;
  stemDfByCancer: Map<string, Map<string, number>>;
  superByHead: Map<string, ReasoningSupersession>;
  /** Each claim's statement and id as one normalised string with a space at both ends: what a study label is looked for in. */
  claimText: Map<string, string>;
  /** Every name a trial goes by in the index, as token lists: KEYNOTE-024 and KEYNOTE-189 are two names of one record. */
  trialLabels: Map<string, string[][]>;
  /** The population strata a question can name, from the strata of the claims in the index. */
  stratumCues: StratumCue[];
  tokensOfClaim: (c: ReasoningClaim) => Set<string>;
  stemsOfClaim: (c: ReasoningClaim) => Set<string>;
  textOfClaim: (c: ReasoningClaim) => string;
};
const prepared = new WeakMap<ReasoningAskIndex, Prepared>();

export function indexByFirstToken(terms: ReadonlyArray<PreparedTerm>): Map<string, number[]> {
  const byFirst = new Map<string, number[]>();
  const add = (word: string, i: number) => {
    const list = byFirst.get(word);
    if (list) list.push(i);
    else byFirst.set(word, [i]);
  };
  terms.forEach(({ tokens }, i) => {
    if (!tokens.length) return;
    add(tokens[0], i);
    if (tokens.length === 1) add(tokens[0] + "s", i);
  });
  return byFirst;
}

export function scanTermsIndexed(tokens: readonly string[], terms: ReadonlyArray<PreparedTerm>, byFirst: ReadonlyMap<string, number[]>, used?: boolean[]): TermHit[] {
  let matches: Array<{ idx: number; pos: number }> | undefined;
  const tokLen = tokens.length;
  for (let pos = 0; pos < tokLen; pos++) {
    const list = byFirst.get(tokens[pos]);
    if (!list) continue;
    for (let k = 0; k < list.length; k++) {
      const idx = list[k];
      const t = terms[idx];
      const n = t.tokens.length;
      if (pos + n > tokLen) continue;
      let ok = true;
      for (let j = 1; j < n; j++) {
        const q = tokens[pos + j], w = t.tokens[j];
        if (q !== w && !(j === n - 1 && q === `${w}s`)) { ok = false; break; }
      }
      if (ok) (matches ??= []).push({ idx, pos });
    }
  }
  if (!matches) return [];
  const usedArr = used ?? new Array<boolean>(tokLen).fill(false);
  if (matches.length > 1) matches.sort((a, b) => a.idx - b.idx || a.pos - b.pos);
  const hits: TermHit[] = [];
  for (let m = 0; m < matches.length; m++) {
    const { idx, pos } = matches[m];
    const t = terms[idx];
    const n = t.tokens.length;
    const sameShared = t.weak === 3 && hits.some((h) => h.weak === 3 && h.at === pos && h.len === n);
    let ok = true;
    if (!sameShared) {
      for (let j = 0; j < n; j++) if (usedArr[pos + j]) { ok = false; break; }
    }
    if (!ok) continue;
    for (let j = 0; j < n; j++) usedArr[pos + j] = true;
    hits.push({ kind: t.kind, id: t.id, at: pos, len: n, weak: t.weak, spelling: t.spelling });
  }
  return hits;
}

function prepare(index: ReasoningAskIndex): Prepared {
  let p = prepared.get(index);
  if (p) return p;
  const terms = preparedTerms(index.terms.filter((t) => t[1] !== "topic"));
  const topicTerms = preparedTerms(index.terms.filter((t) => t[1] === "topic"));
  const termsByFirst = indexByFirstToken(terms);
  const topicTermsByFirst = indexByFirstToken(topicTerms);
  const vocab = new Map<string, ReasoningTerm[1]>();
  for (const t of terms) vocab.set(`${t.kind}:${t.id}`, t.kind);
  const claimTokens = new Map<string, Set<string>>();
  const stems = new Map<string, Set<string>>();
  const claimText = new Map<string, string>();
  const tokensOfClaim = (c: ReasoningClaim) => {
    let set = claimTokens.get(c.id);
    if (!set) {
      set = new Set(tokensOf(`${c.statement} ${c.id}`).filter((t) => !STOP.has(t)).map(singular));
      claimTokens.set(c.id, set);
    }
    return set;
  };
  const stemsOfClaim = (c: ReasoningClaim) => {
    let set = stems.get(c.id);
    if (!set) {
      set = new Set([...tokensOfClaim(c)].map(stem));
      stems.set(c.id, set);
    }
    return set;
  };
  const textOfClaim = (c: ReasoningClaim) => {
    let t = claimText.get(c.id);
    if (t === undefined) {
      t = ` ${normalise(`${c.statement} ${c.id}`)} `;
      claimText.set(c.id, t);
    }
    return t;
  };
  const termWords = new Set<string>();
  for (const t of index.terms) for (const w of t[0].split(" ")) termWords.add(singular(w));
  const trialLabels = new Map<string, string[][]>();
  for (const t of terms) if (t.kind === "trial") trialLabels.set(t.id, [...(trialLabels.get(t.id) ?? []), t.tokens]);
  const byId = new Map<string, ReasoningClaim>();
  const byCancer = new Map<string, ReasoningClaim[]>();
  const byTrial = new Map<string, ReasoningClaim[]>();
  for (const c of index.claims) {
    byId.set(c.id, c);
    const list = byCancer.get(c.cancer);
    if (list) list.push(c);
    else byCancer.set(c.cancer, [c]);
    for (const tid of c.trials) {
      const tlist = byTrial.get(tid);
      if (tlist) tlist.push(c);
      else byTrial.set(tid, [c]);
    }
  }
  p = {
    terms, termsByFirst, topicTerms, topicTermsByFirst, stems, termWords, vocab, claimTokens, claimText,
    trialLabels, stratumCues: stratumCuesOf(index.claims), byId, byCancer, byTrial, stemDfByCancer: new Map(),
    superByHead: new Map(index.supersessions.map((s) => [s.headResultId, s])),
    tokensOfClaim, stemsOfClaim, textOfClaim,
  };
  prepared.set(index, p);
  return p;
}

export type TermHit = { kind: ReasoningTerm[1]; id: string; at: number; len: number; weak: 0 | 1 | 2 | 3; spelling?: string };

/**
 * Every term found in a token list, longest first, each token used once: a longer name hides the shorter names inside
 * it. The last token of a term may carry a plural `s` in the text (`ADCs`).
 */
export function scanTerms(tokens: readonly string[], terms: ReadonlyArray<PreparedTerm>, used: boolean[] = new Array(tokens.length).fill(false)): TermHit[] {
  const hits: TermHit[] = [];
  for (const t of terms) {
    const n = t.tokens.length;
    for (let i = 0; i + n <= tokens.length; i++) {
      const sameShared = t.weak === 3 && hits.some((h) => h.weak === 3 && h.at === i && h.len === n);
      let ok = true;
      for (let j = 0; j < n && ok; j++) {
        if (used[i + j] && !sameShared) { ok = false; break; }
        const q = tokens[i + j], w = t.tokens[j];
        if (q !== w && !(j === n - 1 && q === `${w}s`)) ok = false;
      }
      if (!ok) continue;
      for (let j = 0; j < n; j++) used[i + j] = true;
      hits.push({ kind: t.kind, id: t.id, at: i, len: n, weak: t.weak, spelling: t.spelling });
    }
  }
  return hits;
}

/** Terms prepared for `scanTerms` from the raw index rows (the builder uses this on claim statements). */
export function preparedTerms(rows: readonly ReasoningTerm[]): PreparedTerm[] {
  return rows
    .map(([phrase, kind, id, weak, spelling]) => ({ tokens: phrase.split(" "), phraseLen: phrase.length, kind, id, weak: (weak ?? 0) as PreparedTerm["weak"], spelling }))
    .sort((a, b) => b.tokens.length - a.tokens.length || b.phraseLen - a.phraseLen)
    .map(({ tokens, kind, id, weak, spelling }): PreparedTerm => ({ tokens, kind, id, weak, spelling }));
}

/* ------------------------------------------------------------------ cues */

/** Receptor groups a question can name. Only those stated outright: "HER2 breast cancer" names none. */
const RECEPTOR_PHRASES: Array<[string, string]> = [
  ["tnbc", "triple-negative"], ["triple negative", "triple-negative"], ["her2 positive", "her2-positive"],
  ["hr positive", "hr-positive-her2-negative"], ["hormone receptor positive", "hr-positive-her2-negative"], ["hormone positive", "hr-positive-her2-negative"], ["er positive", "hr-positive-her2-negative"],
];
/** Phrases that place a question in a phase of treatment. A claim restricted to another phase is not about the question. */
const FIRST_LINE = ["first line", "1l", "frontline", "front line"];
const LATER_LINE = ["second line", "later line", "third line", "2l", "previously treated", "pretreated", "after progression"];
const METASTATIC = ["metastatic", "advanced", "stage iv"];
const ADJUVANT = ["adjuvant", "resected", "after surgery", "residual disease"];
/** Early, curable disease, and life after it: a claim restricted to metastatic disease does not speak to these. */
const EARLY = ["early", "early stage", "curative", "curable", "operable", "resectable", "localised", "localized", "survivor", "survivors", "survivorship"];
const EARLY_LIFE = /\b(?:pregnan\w*|fertility|fertile|conceiv\w*|breastfeed\w*|contracept\w*)\b/;
const NEOADJUVANT = ["neoadjuvant", "preoperative", "pre operative", "before surgery"];
const PCR = ["pcr", "pathologic complete response", "pathological complete response"];
const RESIDUAL = ["residual", "no pcr", "without pcr", "non pcr", "not achieve", "did not achieve"];
/** The neoadjuvant chemotherapy backbone: a question about it is not about what follows residual disease. */
const BACKBONE = ["carboplatin", "anthracycline", "doxorubicin", "epirubicin"];
/** Words that place a question about an evidence base on a population, rather than only naming a drug and a cancer. */
const POPULATION_CUE = /\b(?:older|elderly|aged|younger|young|frail|fit|unfit|ineligible|eligible)\b/;
const SAFETY_CUE = /\b(?:safe|safely|safety|side effects?|toxicit\w*|harms?|adverse)\b/;
const HARM_WORDS = new Set(["safe", "safely", "safety", "side", "effect", "toxicity", "toxicitie", "harm", "adverse", "event", "watch", "risk"]);
/** What a question must say before a pair of options from two phases of treatment is read as the sequence it is. */
const EXPLICIT_SEQUENCE = /\b(?:after|sequenc\w*|then|followed by|relaps\w*)\b/;
const ENDPOINT_PHRASES: Array<[string, string[]]> = [
  ["overall survival", ["overall-survival"]], ["os", ["overall-survival"]],
  ["progression free survival", ["progression-free-survival"]], ["pfs", ["progression-free-survival"]],
  ["invasive disease free survival", ["invasive-disease-free-survival"]], ["idfs", ["invasive-disease-free-survival"]],
  ["disease free survival", ["disease-free-survival", "invasive-disease-free-survival"]], ["dfs", ["disease-free-survival", "invasive-disease-free-survival"]],
  ["event free survival", ["event-free-survival"]], ["efs", ["event-free-survival"]],
  ["recurrence free survival", ["recurrence-free-survival"]], ["pathologic complete response", ["pathologic-complete-response"]], ["pcr", ["pathologic-complete-response"]],
  ["adverse events", ["adverse-event"]], ["side effects", ["adverse-event"]], ["toxicity", ["adverse-event"]], ["safety", ["adverse-event"]],
];
const ABSENCE_CUE = /\b(?:is there|are there|any trials?|any stud(?:y|ies)|any evidence|any rcts?|has any|have any|trial of|trials of|been tested|been studied|been randomi[sz]ed|being tested|being studied|being randomi[sz]ed|currently (?:tested|studied)|ever been|head to head|untested|no trial|no evidence|exist)\b/;
/** Questions about leaving something out: they are answered by the claim that no trial has shown it safe, or the trial that is still running. */
const OMISSION_CUE = /\b(?:omit\w*|omission|de escalat\w*|deescalat\w*|avoid\w*|forgo\w*|skip\w*|spare[ds]?|without)\b/;
/** What a question about two named drugs must say to be read as a question about evidence, unless Ask already read it as one. */
const EVIDENCE_CUE = /\b(?:vs|versus|compar\w*|head to head|better|best|beat|beats|outperform\w*|superior|inferior|trials?|evidence|surviv\w*|benefit\w*|effective\w*|efficacy|work|works|sequenc\w*|order|combin\w*|together|after|then|instead|switch\w*|follow\w*|plus|alongside)\b/;
const EVIDENCE_INTENTS = new Set(["compare", "results", "trials", "evidence"]);
/**
 * What a question about a procedure, a radiotherapy schedule, a monitoring strategy or a biomarker must say before it is
 * read as one about evidence: an endpoint, a trial, a comparison, a risk, a safety or omission question, a prediction.
 * "How is a surgical bra fitted after mastectomy?" says none of these.
 */
const TOPIC_CUE = /\b(?:randomi[sz]ed|trials?|rcts?|evidence|surviv\w*|mortality|death|recurr\w*|relaps\w*|local control|improv\w*|reduc\w*|lower\w*|increas\w*|benefit\w*|harms?|risks?|safe|safely|safety|toxicit\w*|predict\w*|prognos\w*|outcomes?|efficacy|effective\w*|omit\w*|omission|de escalat\w*|avoid\w*|forgo\w*|equivalen\w*|non ?inferior\w*|compar\w*|versus|vs|against|better|worse|superior|tested|studied|being tested|sufficient|enough|need(?:ed)?|necessary|worth|guid\w*|how (?:close|far))\b/;
/** A question about how a thing is done, fitted, stored or scored is about practice, not evidence, whatever else it says. */
const LOGISTICS = /\bhow (?:is|are|do|does|did|should|to|can|will)\b.*\b(?:fit(?:ted)?|perform(?:ed)?|measured|scored|stored|separated|marked|scheduled|identified|prepared?|collected|processed|planned|diagnosed|defined|labell?ed|taken|done|carried out)\b/;
/**
 * Topics that answer one another's questions: a claim about completion dissection speaks to a question about axillary
 * dissection, one about regional irradiation to a question about radiation after mastectomy. A topic not listed is its own family.
 */
const TOPIC_FAMILIES: Record<string, string[]> = {
  axilla: ["axillary-dissection", "targeted-axillary-dissection", "axillary-radiotherapy", "completion-lymph-node-dissection", "sentinel-node-biopsy"],
  "nodal-radiotherapy": ["postmastectomy-radiotherapy", "regional-nodal-irradiation"],
  "breast-radiotherapy": ["tumour-bed-boost", "hypofractionated-radiotherapy", "partial-breast-irradiation"],
  "mastectomy-type": ["nipple-sparing-mastectomy", "skin-sparing-mastectomy", "contralateral-prophylactic-mastectomy"],
  reproductive: ["ovarian-suppression", "fertility-preservation", "pregnancy-after-cancer"],
  "circulating-dna": ["ctdna", "minimal-residual-disease"],
};
const FAMILY_OF = new Map(Object.entries(TOPIC_FAMILIES).flatMap(([f, ts]) => ts.map((t) => [t, f] as const)));
const familyOf = (topic: string) => FAMILY_OF.get(topic) ?? topic;
/** Topics that place a question (after mastectomy, with conservation) more than they say what it asks: never required when another topic is named. */
const CONTEXT_TOPICS = new Set(["mastectomy", "breast-conservation", "breast-reconstruction", "whole-breast-irradiation"]);
/** A bare word that names a topic only beside the words that say which: "boost" is a radiotherapy boost beside radiation, not a boost to immunity. */
const TOPIC_WORD_CONTEXT: Record<string, RegExp> = { boost: /\b(?:radi\w*|irradiat\w*|tumou?r bed|conservation|lumpectomy|gy|fractions?|local recurrence)\b/ };
/** Acronyms and names that are in no claim but are not a study a reader is asking about. */
const GENERIC_NAMES = new Set(["mri", "ct", "pet", "dna", "rna", "rct", "rcts", "fda", "ema", "nhs", "uk", "us", "usa", "eu", "who", "brca", "brca1", "brca2", "her2", "er", "pr", "hr", "ihc", "fish", "ngs", "ii", "iii", "iv"]);
/** Words that make a question about two drugs joined by "or" a question about choosing between them. */
const CHOICE_WORDS = /\b(?:which|better|best|choose|choice|prefer\w*|instead|rather|first|options?|evidence|trials?|compar\w*)\b/;
const SEQUENCE_CUE = /\b(?:after|following|then|before|sequenc\w*|order|switch\w*|next|combined?|combination|together|plus|alongside)\b/;

const endpointHintsIn = (tokens: readonly string[]) => ENDPOINT_PHRASES.some(([phrase]) => phraseAt(tokens, phrase).length > 0);
const phraseAt = (tokens: readonly string[], phrase: string): number[] => {
  const p = phrase.split(" "); const out: number[] = [];
  for (let i = 0; i + p.length <= tokens.length; i++) if (p.every((w, j) => tokens[i + j] === w)) out.push(i);
  return out;
};

/* ------------------------------------------------------------------ population strata */

/**
 * A population stratum a question can name: one value of one dimension of a claim's situation (`nsclcHistology:
 * non-squamous`, `pdl1TumourCells: below-1`), with the words that say it. Cues are made from the strata of the claims in
 * the index, so nothing here names a cancer, a trial or a dimension.
 */
export type StratumCue = { dim: string; value: string; phrases: string[][]; anchors: string[] | null };

/** Words of a dimension's name that say nothing about which dimension it is. */
const GENERIC_DIM_WORDS = new Set(["status", "group", "state", "setting", "type", "level", "category", "tumour", "tumor", "cell", "cells", "line", "disease", "metastatic", "advanced", "early", "first", "later", "band", "context", "function", "history", "response", "risk", "therapy", "treatment", "node", "nodes", "regimen", "exposure", "fitness", "mutation", "alteration", "expression", "result"]);
/** Words that name no stratum on their own: a phrase made only of these (`not given`, `below 1`, `wild type`) needs its dimension named beside it. */
const GENERIC_VALUE_WORDS = new Set(["given", "not", "none", "other", "yes", "no", "low", "high", "positive", "negative", "wild", "type", "mutated", "mutant", "present", "absent", "eligible", "ineligible", "detected", "complete", "partial", "one", "two", "three", "four", "five", "under", "over", "below", "above", "or", "more", "less", "to", "and", "of", "at", "least", "unknown", "stable", "initial", "first", "second", "planned", "meets", "outside", "i", "ii", "iii", "iv", "a", "b", "c", "average", "primary", "recurrent", "face", "left", "right", "fit", "frail", "progressed"]);
const SPELLINGS: Array<[RegExp, string]> = [[/\bfavorable\b/g, "favourable"], [/\btumor/g, "tumour"], [/\bhemato/g, "haemato"], [/\bestrogen/g, "oestrogen"]];
/** Strata whose usual name in a question is not the value's own words. */
const VALUE_SYNONYMS: Record<string, string[]> = {
  pcr: ["pathologic complete response", "pathological complete response", "complete pathologic response", "complete pathological response"],
  "rcb i": ["residual disease", "residual"], "rcb ii": ["residual disease", "residual"], "rcb iii": ["residual disease", "residual"], "residual class not stated": ["residual disease", "residual"],
  mhspc: ["metastatic hormone sensitive prostate cancer", "hormone sensitive prostate cancer"],
  mcrpc: ["metastatic castration resistant prostate cancer", "castration resistant prostate cancer"],
};
/** Age strata are named by "older" or "younger" as often as by the cut. */
const OLDER_VALUE = /^(?:\d+-or-older|older|elderly|over-\d+)$/;
const YOUNGER_VALUE = /^(?:under-\d+|younger)$/;
const OLDER_WORDS = /\b(?:older|elderly)\b/;
const YOUNGER_WORDS = /\b(?:younger|young adults?)\b/;
const camelWords = (dim: string) => dim.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(" ").filter(Boolean);

/** The cues for every stratum value that any claim in the list is restricted to. */
export function stratumCuesOf(claims: readonly ReasoningClaim[]): StratumCue[] {
  const seen = new Map<string, StratumCue>();
  // A stratum whose value is a drug (concurrent capecitabine, adjuvant trastuzumab) is the question's intervention, not its population.
  const drugNames = new Set<string>();
  for (const c of claims) for (const d of c.drugs) drugNames.add(d);
  for (const c of claims) for (const [dim, values] of Object.entries(c.strata ?? {})) for (const value of values) {
    const key = `${dim}\u0000${value}`;
    if (seen.has(key) || drugNames.has(value)) continue;
    const base = normalise(value.replace(/-/g, " "));
    if (!base) continue;
    // "Without immunotherapy" names the stratum that was not given it, beside the dimension's own words.
    const negated = base === "not given" || base === "none" ? ["without", "no"] : [];
    const phrases = unique([base, ...SPELLINGS.map(([re, to]) => base.replace(re, to)), ...(VALUE_SYNONYMS[base] ?? []), ...negated]).map((x) => x.split(" "));
    // A phrase of one or two generic words ("below 1", "not given") says nothing unless the dimension is named beside it.
    const distinctive = phrases[0].some((w) => !GENERIC_VALUE_WORDS.has(w) && !/^\d+$/.test(w) && w.length >= 3);
    const anchors = camelWords(dim).filter((w) => !GENERIC_DIM_WORDS.has(w));
    seen.set(key, { dim, value, phrases, anchors: distinctive && (phrases[0].length > 1 || phrases[0][0].length >= 6 || VALUE_SYNONYMS[base]) ? null : anchors });
  }
  return [...seen.values()];
}

/**
 * The strata the question itself names, by dimension: "below 1% PD-L1", "nonsquamous", "HRD-positive", "older people".
 * A stratum is named only by its own words (a value made of generic words must have its dimension named within a few
 * words of it), so a question that names none leaves every claim in the running. `intervention` are the phrases of the
 * question that name a drug, a class or a procedure: "regional nodal irradiation" is what is asked about, not the
 * `regional-nodal` field of the people, so a stratum is never read inside one of them.
 */
type IndexedCues = {
  byFirst: Map<string, number[]>;
  ageIdx: number[];
};
const cueIndexCache = new WeakMap<readonly StratumCue[], IndexedCues>();
function indexCues(cues: readonly StratumCue[]): IndexedCues {
  let hit = cueIndexCache.get(cues);
  if (hit) return hit;
  const byFirst = new Map<string, number[]>();
  const ageIdx: number[] = [];
  const add = (word: string, i: number) => {
    const list = byFirst.get(word);
    if (list) { if (list[list.length - 1] !== i) list.push(i); }
    else byFirst.set(word, [i]);
  };
  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    if (OLDER_VALUE.test(cue.value) || YOUNGER_VALUE.test(cue.value)) ageIdx.push(i);
    for (const phrase of cue.phrases) {
      if (!phrase.length) continue;
      add(phrase[0], i);
      if (phrase.length > 1) add(phrase.join(""), i);
    }
  }
  hit = { byFirst, ageIdx };
  cueIndexCache.set(cues, hit);
  return hit;
}

export function namedStrata(question: string, cues: readonly StratumCue[], intervention: readonly string[] = []): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  if (!cues.length) return out;
  const cueText = question
    .replace(/(?:≥|>=)\s*(\d+)/g, " $1 or more ").replace(/(?:≤|<=)\s*(\d+)/g, " $1 or less ")
    .replace(/<\s*(\d+)/g, " below $1 ").replace(/>\s*(\d+)/g, " above $1 ")
    .replace(/\bat least (\d+)/gi, " $1 or more ").replace(/\b(?:less than|under|fewer than) (\d+)/gi, " below $1 ");
  const text = normalise(cueText);
  const tokens = text ? text.split(" ") : [];
  const { byFirst, ageIdx } = indexCues(cues);
  const hasOlder = OLDER_WORDS.test(text);
  const hasYounger = YOUNGER_WORDS.test(text);
  const candidateIdx = new Set<number>();
  for (let i = 0; i < tokens.length; i++) {
    const list = byFirst.get(tokens[i]);
    if (list) for (let k = 0; k < list.length; k++) candidateIdx.add(list[k]);
  }
  // Every value the question's words reach, as a span of its tokens; within a dimension a longer span hides the shorter ones
  // inside it ("non-squamous" is not also "squamous").
  const found: Array<{ dim: string; value: string; at: number; len: number; weight: number }> = [];
  if (hasOlder || hasYounger) for (const i of ageIdx) candidateIdx.add(i);
  // In cue order: the order of `found` sets the order of the dimensions and values returned.
  for (const idx of [...candidateIdx].sort((a, b) => a - b)) {
    const cue = cues[idx];
    if ((hasOlder && OLDER_VALUE.test(cue.value)) || (hasYounger && YOUNGER_VALUE.test(cue.value))) { found.push({ dim: cue.dim, value: cue.value, at: -1, len: 0, weight: 1 }); continue; }
    for (const phrase of cue.phrases) {
      const joined = phrase.length > 1 ? phrase.join("") : "";
      let at = -1, len = 0;
      for (let i = 0; i < tokens.length && at < 0; i++) {
        if (phrase.every((w, j) => tokens[i + j] === w)) { at = i; len = phrase.length; }
        else if (joined && tokens[i] === joined) { at = i; len = 1; }
      }
      if (at < 0) continue;
      const said = ` ${tokens.slice(at, at + len).join(" ")} `;
      if (intervention.some((x) => x.includes(said))) continue;
      if (cue.anchors) {
        const near = [...tokens.slice(Math.max(0, at - 4), at), ...tokens.slice(at + len, at + len + 4)].join("");
        if (!cue.anchors.length || !cue.anchors.some((a) => near.includes(a))) continue;
      }
      found.push({ dim: cue.dim, value: cue.value, at, len, weight: phrase.length });
      break;
    }
  }
  for (const f of found) {
    const hidden = f.at >= 0 && found.some((o) => o !== f && o.dim === f.dim && o.at >= 0 && o.weight > f.weight && o.at < f.at + f.len && f.at < o.at + o.len);
    if (!hidden) (out.get(f.dim) ?? out.set(f.dim, new Set()).get(f.dim)!).add(f.value);
  }
  return out;
}

/** Whether a claim's strata contradict what the question named: a dimension both state, with no value in common. */
const contradictsNamed = (strata: Record<string, string[]> | undefined, named: ReadonlyMap<string, ReadonlySet<string>>): boolean => {
  if (!strata) return false;
  for (const [dim, values] of named) { const have = strata[dim]; if (have?.length && !have.some((v) => values.has(v))) return true; }
  return false;
};
/** Two claims whose strata cannot both hold of one person: a dimension both state, with no value in common. */
const strataConflict = (a?: Record<string, string[]>, b?: Record<string, string[]>): boolean => {
  if (!a || !b) return false;
  return Object.keys(a).some((d) => b[d]?.length && a[d].length && !a[d].some((v) => b[d].includes(v)));
};
/** The dimensions on which `x` is narrower than `y`, when `x` is nowhere wider (a subgroup of it): none when it is not one. */
const narrowerDims = (x?: Record<string, string[]>, y?: Record<string, string[]>): string[] => {
  const out: string[] = [];
  for (const [d, yv] of Object.entries(y ?? {})) { const xv = x?.[d]; if (!xv?.length || !xv.every((v) => yv.includes(v))) return []; if (xv.length < yv.length) out.push(d); }
  for (const d of Object.keys(x ?? {})) if (!y?.[d]?.length) out.push(d);
  return out;
};
const TIER_ORDER: Record<ReasoningTier, number> = { high: 0, moderate: 1, low: 2, "very-low": 3, untested: 4 };
const EVIDENCE_KINDS = new Set<ReasoningKind>(["effect", "rate", "prognosis", "safety"]);
const sharesTrial = (a: ReasoningClaim, b: ReasoningClaim) => a.trials.some((t) => b.trials.includes(t));

/* ------------------------------------------------------------------ the matcher */

const unique = <T,>(xs: readonly T[]): T[] => [...new Set(xs)];

/** Whether the two sides of a comparison give the drugs the question named, one side each, and nothing is named twice. */
function splitsDrugs(c: ReasoningComparison, drugs: readonly string[]): boolean {
  const a = drugs.filter((d) => c.drugsA.includes(d)), b = drugs.filter((d) => c.drugsB.includes(d));
  return a.length > 0 && b.length > 0 && !a.some((d) => b.includes(d)) && a.length + b.length === drugs.length;
}

/**
 * What the argument graph says about a question, or undefined when the question does not name something it models.
 *
 * `namedIds` are the records the question itself named (Ask's own name resolution); a drug among them is trusted as a
 * drug mention. Trials come only from this index's own names, because Ask resolves a word like "TNBC" to a trial record
 * and a card must not follow it there. `opts.intent` is Ask's reading of the question; a question about what something
 * is, whether it is approved, what it costs or who makes it gets no card.
 */
export function matchReasoningForQuestion(question: string, namedIds: readonly string[], index: ReasoningAskIndex, opts: { intent?: string } = {}): ReasoningCard | undefined {
  if (opts.intent && SKIP_INTENTS.has(opts.intent)) return undefined;
  if (!index.claims.length) return undefined;
  const p = prepare(index);
  const text = normalise(question);
  const tokens = text ? text.split(" ") : [];
  if (!tokens.length) return undefined;

  const used = new Array<boolean>(tokens.length).fill(false);
  const hits = scanTermsIndexed(tokens, p.terms, p.termsByFirst, used);
  const drugs = new Set(hits.filter((h) => h.kind === "drug").map((h) => h.id));
  for (const id of namedIds) if (p.vocab.get(`drug:${id}`) === "drug") drugs.add(id);
  const cancers = new Set(hits.filter((h) => h.kind === "cancer").map((h) => h.id));
  const classes = new Set(hits.filter((h) => h.kind === "class").map((h) => h.id));

  // A trial named by one lower-case word counts only when it is written as the trial is (OlympiA, KATHERINE), when a drug
  // or cancer of its own claims stands in the question too, or, for a coined name and not an ordinary word, when the
  // question says what it is asking of a trial (an endpoint, "survival", "results"). Ask's own resolution is not enough:
  // it reads "idea" as the IDEA collaboration.
  const clinicalCue = /\b(?:trials?|stud(?:y|ies)|surviv\w*|hazard|benefit\w*|results?|efficacy|outcomes?|toxicity|safety)\b/.test(text);
  const trialHits = hits.filter((h) => h.kind === "trial");
  const trials = new Set<string>();
  for (const h of trialHits) {
    if (!h.weak) { trials.add(h.id); continue; }
    const verbatim = !!h.spelling && /[A-Z]/.test(h.spelling.slice(1)) && new RegExp(`(^|[^A-Za-z0-9])${h.spelling.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9])`).test(question);
    const own = p.byTrial.get(h.id) ?? [];
    const corroborated = own.some((c) => c.drugs.some((d) => drugs.has(d)) || cancers.has(c.cancer));
    if (h.weak === 3) { if (corroborated) trials.add(h.id); continue; }
    if (verbatim || corroborated || (h.weak === 1 && (clinicalCue || endpointHintsIn(tokens)))) trials.add(h.id);
  }
  const otherCancer = hits.some((h) => h.kind === "cancer" && h.id === OTHER_CANCER);
  cancers.delete(OTHER_CANCER);

  const receptors = new Set<string>();
  for (const [phrase, value] of RECEPTOR_PHRASES) if (phraseAt(tokens, phrase).length) receptors.add(value);
  const endpointHints = new Set<string>();
  for (const [phrase, ids] of ENDPOINT_PHRASES) {
    // "After pCR" identifies the population for a subsequent decision. A result measuring
    // how often pCR occurred cannot answer that question by matching the endpoint alone.
    const positions = phraseAt(tokens, phrase);
    if (positions.some(i => !PCR.includes(phrase) || !["after", "following", "post"].includes(tokens[i - 1]))) {
      ids.forEach(e => endpointHints.add(e));
    }
  }
  // In a trial survival question, avoid filling the card with response
  // or toxicity results. Keep the explicit DFS, PFS and EFS readings above.
  if (trials.size && !endpointHints.size && /\bsurvival\b/.test(text) && !/\bfree survival\b/.test(text)) endpointHints.add("overall-survival");
  const wantAbsence = ABSENCE_CUE.test(text);
  const sequence = SEQUENCE_CUE.test(text);

  // Topics: the procedures, radiotherapy schedules, monitoring strategies and biomarkers the question names. They carry a
  // question that names no drug and no trial, but only when it names a cancer (or the topic belongs to one cancer alone)
  // and says what it asks of the evidence; a question about how a thing is done is never matched.
  const topicHits = scanTermsIndexed(tokens, p.topicTerms, p.topicTermsByFirst).filter((h) => h.len > 1 || !TOPIC_WORD_CONTEXT[tokens[h.at]] || TOPIC_WORD_CONTEXT[tokens[h.at]].test(text));
  const topics = new Set(topicHits.map((h) => h.id));
  const topicWords = new Set(topicHits.flatMap((h) => tokens.slice(h.at, h.at + h.len)));
  if (!cancers.size && !otherCancer && topics.size) {
    const lists = [...topics].map((t) => index.topicCancers?.[t] ?? []).filter((xs) => xs.length > 0);
    const implied = lists.length
      ? lists.slice(1).reduce((acc, xs) => acc.filter((c) => xs.includes(c)), [...lists[0]])
      : [];
    if (implied.length === 1) cancers.add(implied[0]);
  }
  const D = [...drugs], T = [...trials], C = [...cancers];
  // What the question's own cancer says is all a question about a topic is read against, so the card is the same whether the
  // index holds the claims of every cancer or only of that one (see `selectReasoningShards`).
  const inCancers = !C.length ? index.claims : C.length === 1 ? (p.byCancer.get(C[0]) ?? []) : index.claims.filter((c) => cancers.has(c.cancer));
  // A study the question names that the index has never heard of (c-TRAK TN) is not answered by claims about its topic.
  // Only a part written as a name counts ("TRAK" in c-TRAK, "ctDNA"); "guided" in ctDNA-guided is a word.
  const studyWords = (question.match(/[A-Za-z0-9]+/g) ?? []).filter((w) => /[A-Z]/.test(w) && (w.match(/[A-Z0-9]/g) ?? []).length >= 2);
  const unknownStudy = topics.size > 0 && studyWords.some((w) => tokensOf(w).some((t) => t.length >= 4 && !/^\d+$/.test(t) && !GENERIC_NAMES.has(t) && !p.termWords.has(singular(t)) && !inCancers.some((c) => p.tokensOfClaim(c).has(singular(t)))));
  // A question about "me" is about one person's choice, which a card of what the trials found does not answer.
  const personal = /\b(?:i|me|my|mine|myself|i m|i ve|i d|i ll)\b/.test(text);
  const topicAsked = topics.size > 0 && C.length > 0 && TOPIC_CUE.test(text) && !LOGISTICS.test(text) && !unknownStudy && !personal;
  // Every family of topic the question names must be on the claim, bar the ones that only place the question.
  const questionFamilies = unique([...topics].map(familyOf));
  const primaryFamilies = questionFamilies.filter((f) => [...topics].some((t) => familyOf(t) === f && !CONTEXT_TOPICS.has(t)));
  const requiredFamilies = primaryFamilies.length ? primaryFamilies : questionFamilies;
  if (!D.length && !T.length && !(classes.size && C.length) && !topicAsked) return undefined;
  // Two drugs joined by "or" are a choice between them when a cancer is named or the question says it is about choosing.
  const orChoice = /\bor\b/.test(text) && (C.length > 0 || CHOICE_WORDS.test(text));
  // A question about two drugs is read as one about evidence only when it says so, or Ask read it that way.
  if (!T.length && D.length >= 2 && !EVIDENCE_CUE.test(text) && !orChoice && !EVIDENCE_INTENTS.has(opts.intent ?? "")) return undefined;
  // A cancer the graph does not model, with no cancer it does: the drugs are being asked about somewhere else (melanoma).
  if (!T.length && otherCancer && !C.length) return undefined;

  const asks = (list: string[]) => list.some((p) => phraseAt(tokens, p).length > 0);
  const [first, later, metastatic, adjuvant] = [asks(FIRST_LINE), asks(LATER_LINE), asks(METASTATIC), asks(ADJUVANT)];
  const early = asks(EARLY) || EARLY_LIFE.test(text);
  const residual = asks(RESIDUAL);
  const pcr = asks(PCR);
  // "After neoadjuvant pembrolizumab" places a question after surgery; "neoadjuvant carboplatin" places it before.
  const neoadjuvant = NEOADJUVANT.some((p) => phraseAt(tokens, p).some((i) => !/^(?:after|following|post)$/.test(tokens[i - 1] ?? "")));
  const backbone = asks(BACKBONE) || drugs.has("carboplatin") || drugs.has("doxorubicin") || drugs.has("epirubicin");
  const postNeoadjuvantOnly = (phase?: readonly string[]) => !!phase && phase.length > 0 && phase.every((v) => v === "post-neoadjuvant");
  const phaseOk = (phase?: readonly string[]) => {
    if (!phase) return true;
    if (first && !later && !phase.some((v) => /first-line/.test(v))) return false;
    if (later && !first && !phase.some((v) => /later-line/.test(v))) return false;
    if (metastatic && !adjuvant && !phase.some((v) => /metastatic|advanced/.test(v))) return false;
    if (adjuvant && !metastatic && !phase.some((v) => /adjuvant/.test(v) && v !== "neoadjuvant")) return false;
    // Early disease, pregnancy or fertility: a claim that holds only in metastatic disease is about other people.
    if ((early || adjuvant || neoadjuvant || pcr) && !metastatic && phase.every((v) => /metastatic|advanced/.test(v))) return false;
    // Before surgery: a claim that holds only after it is about another decision.
    if (neoadjuvant && !residual && !adjuvant && !phase.includes("neoadjuvant")) return false;
    return true;
  };
  // Pathologic complete response, or the neoadjuvant backbone, is not the residual-disease question that follows it.
  const strataOk = (c: ReasoningClaim) => {
    if (residual) return true;
    if (pcr && !/complete response|\bpcr\b/i.test(c.statement) && (postNeoadjuvantOnly(c.phase) || /\bresidual\b/i.test(c.statement))) return false;
    if (!adjuvant && backbone && postNeoadjuvantOnly(c.phase)) return false;
    return true;
  };
  const receptorOk = (r?: readonly string[]) => !r || !receptors.size || r.some((x) => receptors.has(x));
  const cancerOk = (c: string) => !C.length || cancers.has(c);
  // The population the question names ("below 1% PD-L1", "nonsquamous", "older"): a claim restricted to another is not about it.
  // A biomarker observation in one study can be the exact population in another
  // (L-MOCA and PAOLA-1). Only mask topics that are not themselves stratum values.
  const interventionTopics = topicHits.filter(h => !p.stratumCues.some(cue => cue.value === h.id));
  const intervention = [...hits, ...interventionTopics].filter((h) => h.kind !== "cancer" && h.kind !== "trial").map((h) => ` ${tokens.slice(h.at, h.at + h.len).join(" ")} `);
  const named = namedStrata(question, p.stratumCues, intervention);
  // Positive nodes after treatment refer to residual nodal disease.
  // A positive needle sample before treatment does not establish that.
  const residualNodes = /\b(?:positive (?:lymph )?nodes|nodes (?:remain |still )?positive) after (?:neoadjuvant|preoperative)\b/.test(text);
  if (residualNodes) named.set("postNeoadjuvantPathNodes", new Set(["ypN-micro", "ypN-macro"]));
  const afterPcr = !residual && PCR.some(phrase => phraseAt(tokens, phrase).some(i => ["after", "following", "post"].includes(tokens[i - 1])));
  if (afterPcr) named.set("pathologicResponse", new Set(["pcr"]));
  const stratumOk = (c: ReasoningClaim) => !contradictsNamed(c.strata, named);
  // A trial named by one of its several names (KEYNOTE-189 of KEYNOTE-024 and KEYNOTE-189) is about the claims that carry
  // that name, not the ones that carry only its sibling's.
  const namedLabels = trialHits.filter((h) => trials.has(h.id)).map((h) => ({ id: h.id, own: ` ${tokens.slice(h.at, h.at + h.len).join(" ")} ` }));
  const foreignLabel = (c: ReasoningClaim) => {
    if (!namedLabels.some(({ id }) => c.trials.includes(id))) return false;
    const text = p.textOfClaim(c);
    return namedLabels.some(({ id, own }) => c.trials.includes(id) && !text.includes(own)
      && (p.trialLabels.get(id) ?? []).some((l) => {
        // Another name of the record (KEYNOTE-024), not another spelling of the one asked about (B-51, B51, NSABP B-51).
        const w = ` ${l.join(" ")} `, [a, b] = [w.replace(/ /g, ""), own.replace(/ /g, "")];
        return !a.includes(b) && !b.includes(a) && text.includes(w);
      }));
  };

  // Words the question adds beyond the names it used: what separates the adjuvant claim from the first-line one.
  const content = new Set(tokens.filter((t, i) => !used[i] && !STOP.has(t) && t.length > 2).map(singular).map((t) => (t === "elderly" ? "older" : t)));
  // How many of the claims of the question's cancer say each word: a word few of them say tells claims apart.
  let stemCounts: Map<string, number> | undefined;
  const stemDf = () => {
    if (!stemCounts) {
      if (C.length === 1) {
        stemCounts = p.stemDfByCancer.get(C[0]);
        if (!stemCounts) {
          stemCounts = new Map();
          for (const c of inCancers) for (const t of p.stemsOfClaim(c)) stemCounts.set(t, (stemCounts.get(t) ?? 0) + 1);
          p.stemDfByCancer.set(C[0], stemCounts);
        }
      } else {
        stemCounts = new Map();
        for (const c of inCancers) for (const t of p.stemsOfClaim(c)) stemCounts.set(t, (stemCounts.get(t) ?? 0) + 1);
      }
    }
    return stemCounts;
  };
  const questionStems = new Set([...content].filter((t) => !topicWords.has(t)).map(stem));
  // "How close to the nipple" asks about distance.
  if (/\bhow (?:close|far)\b/.test(text)) questionStems.add(stem("distance"));
  const nodalResponse = /\b(?:nod\w*|axilla\w*)\b.*\b(?:clear\w*|response|negative|downstag\w*)\b|\b(?:ypn0|ycn0)\b/.test(text) && /\b(?:chemo\w*|neoadjuvant|preoperative|systemic)\b/.test(text);
  const rawOverlap = (c: ReasoningClaim) => { const ct = p.tokensOfClaim(c); let n = 0; for (const t of content) if (ct.has(t)) n++; return n; };
  const overlap = (c: ReasoningClaim) => Math.min(rawOverlap(c), 3);
  // A shared word that is not itself a word for harms: "radiotherapy" in "is olaparib safe with radiotherapy", not "side effects".
  const specificOverlap = (c: ReasoningClaim) => { const ct = p.tokensOfClaim(c); let n = 0; for (const t of content) if (!HARM_WORDS.has(t) && ct.has(t)) n++; return n; };
  const endpointMatch = (c: ReasoningClaim) => endpointHints.size > 0 && c.endpoints.some((e) => endpointHints.has(e));

  /* comparisons: two or more named drugs, one on each side of a pair of options */
  const rtCue = /\b(?:radiotherapy|radiation|irradiation|pmrt|boost|fractions?)\b/;
  const asksRt = rtCue.test(text);
  let comparisons: ReasoningComparison[] = [];
  let pairwise = false;
  if (D.length >= 2) {
    const bestPerModel = new Map<string, { c: ReasoningComparison; extra: number }>();
    const pick = (drugSet: readonly string[]) => {
      for (const c of index.comparisons) {
        if (!cancerOk(c.cancer) || !receptorOk(c.receptor) || !phaseOk(c.phase) || !splitsDrugs(c, drugSet)) continue;
        // Adjuvant nivolumab against first-line pembrolizumab with axitinib is a sequence, not a choice, unless asked as one.
        if (c.crossPhase && !EXPLICIT_SEQUENCE.test(text)) continue;
        const extra = c.drugsA.length + c.drugsB.length - drugSet.length;
        const held = bestPerModel.get(c.modelId);
        const rank = (x: ReasoningComparison) => (x.relation === "head-to-head" ? 0 : 2) + (x.crossPhase ? 1 : 0);
        if (!held || rank(c) < rank(held.c) || (rank(c) === rank(held.c) && extra < held.extra)) bestPerModel.set(c.modelId, { c, extra });
      }
    };
    pick(D);
    // Three drugs ("capecitabine or pembrolizumab or olaparib") that no pair of options holds together: a pair of options holds two, so every pair is tried.
    if (!bestPerModel.size && D.length === 3) { pairwise = true; for (const [i, a] of D.entries()) for (const b of D.slice(i + 1)) pick([a, b]); }
    const compScore = (x: { c: ReasoningComparison; extra: number }) => {
      const c = x.c;
      const meta = normalise(`${index.names[c.modelId] ?? ""} ${c.labelA} ${c.labelB}`);
      const isRtModel = rtCue.test(meta);
      const hasEvidence = c.headToHeadClaims.length > 0 || !!c.untestedWarning?.claims.length || !!c.safetyClaims?.length;
      let s = (c.relation === "head-to-head" ? 10 : 0) + (hasEvidence ? 3 : 0) + (c.receptor && receptors.size ? 2 : 0) - x.extra;
      if (isRtModel !== asksRt) s += isRtModel ? -4 : 0;
      else if (isRtModel && asksRt) s += 3;
      const metaTokens = new Set(meta.split(" ").filter((t) => !STOP.has(t)).map(singular));
      let ov = 0;
      for (const t of content) if (metaTokens.has(t)) ov++;
      return s + Math.min(ov, 3) * 0.5;
    };
    comparisons = [...bestPerModel.values()].sort((a, b) => compScore(b) - compScore(a) || a.extra - b.extra || a.c.modelId.localeCompare(b.c.modelId)).map((x) => x.c);
  }

  /* claims */
  const directClaims = new Set(comparisons.slice(0, 1 + CARD_SETTINGS).flatMap((c) => c.headToHeadClaims));
  type Scored = { c: ReasoningClaim; score: number };
  const scored: Scored[] = [];
  // What a question naming one drug and a cancer says it wants of the evidence, beyond the two names.
  const settingCue = first || later || metastatic || adjuvant || early || neoadjuvant || pcr || residual;
  const intentCue = clinicalCue || endpointHints.size > 0 || SAFETY_CUE.test(text) || POPULATION_CUE.test(text) || settingCue;
  const safetyAsked = SAFETY_CUE.test(text);
  const efficacyAsked = !safetyAsked && !endpointHints.size && /\b(?:effective|effectiveness|efficacy)\b/.test(text);
  const omission = OMISSION_CUE.test(text);
  // A question about a neoadjuvant regimen is about the claims that hold before surgery, not the ones that span or follow it.
  const neoOriented = (neoadjuvant || backbone) && !adjuvant && !residual;
  const asksQuality = /\b(?:quality|qol|life|patient reported|prom|proms)\b/.test(text);
  for (const c of inCancers) {
    if (!receptorOk(c.receptor) || !phaseOk(c.phase) || !strataOk(c) || !stratumOk(c) || (namedLabels.length > 0 && foreignLabel(c))) continue;
    let drugHits = 0;
    for (let i = 0; i < D.length; i++) if (c.drugs.includes(D[i])) drugHits++;
    const trialHit = T.length > 0 && T.some((t) => c.trials.includes(t));
    // Three or more drugs ("capecitabine or pembrolizumab or olaparib"): a claim about two of them speaks to the choice.
    const allDrugs = D.length >= 2 && (drugHits === D.length || (D.length === 3 && drugHits >= 2));
    const claimTopics = topicAsked ? c.topics ?? [] : [];
    // An absence claim records a search for one part of what is asked ("is ctDNA-guided surveillance being tested"): when the
    // question asks whether anything has been tested, it need speak to only one of the topics; any other claim, to every one.
    const familyHit = (f: string) => claimTopics.some((t) => familyOf(t) === f);
    const topicOk = claimTopics.length > 0 && (wantAbsence && c.kind === "absence" ? requiredFamilies.some(familyHit) : requiredFamilies.every(familyHit));
    const singleDrugCandidate = D.length === 1 && drugHits === 1 && (c.core ?? c.drugs).includes(D[0]);
    const classCandidate = !trialHit && !allDrugs && !topicOk && classes.size > 0 && C.length > 0 && (wantAbsence || sequence) && c.kind === "absence";
    if (!trialHit && !allDrugs && !topicOk && !singleDrugCandidate && !classCandidate) continue;
    let qualifies = false;
    let ov = -1;
    const getOv = () => (ov < 0 ? (ov = overlap(c) + (endpointMatch(c) ? 1 : 0)) : ov);
    if (trialHit) qualifies = true;
    else if (allDrugs) qualifies = true;
    else if (topicOk) qualifies = true;
    else if (classCandidate) qualifies = [...classes].some((k) => (index.classes[k] ?? []).filter((d) => c.drugs.includes(d)).length >= 2);
    else if (singleDrugCandidate) {
      // One drug the claim itself gives, in a named cancer: two further words the claim shares, or one together with a
      // word saying what is asked (an endpoint, survival, safety, a population), or a setting the claim is restricted to.
      // With no cancer named, only a question about safety reaches a claim about harms that shares its words
      // ("olaparib safe with radiotherapy").
      if (C.length) qualifies = (settingCue && !!c.phase?.length) || getOv() >= 2 || (intentCue && (getOv() >= 1 || endpointMatch(c)));
      // With no cancer or trial, incidental words like "months" cannot place a personal
      // treatment question in the population of a particular safety study.
      else qualifies = !personal && safetyAsked && c.kind === "safety" && specificOverlap(c) >= 1;
    }
    if (!qualifies) continue;
    let score = (trialHit ? 6 : 0) + drugHits * 2 + (C.length ? 1.5 : 0) + getOv() + (c.receptor && receptors.size ? 1 : 0);
    // A claim about the procedure or schedule asked about; one that is about several others too is about something else as well.
    if (topicOk) {
      // The topic itself over a topic of the same family, and a topic that places the question (mastectomy, conservation) over
      // none; a word the question says that few claims say over one that many do.
      const exactTopics = claimTopics.filter((t) => topics.has(t));
      const primaryExact = exactTopics.filter((t) => !CONTEXT_TOPICS.has(t)).length;
      let rare = 0;
      for (const t of questionStems) if (p.stemsOfClaim(c).has(t)) rare += Math.log(inCancers.length / (stemDf().get(t) ?? 1));
      const unasked = claimTopics.filter((t) => !topics.has(t) && !questionFamilies.includes(familyOf(t)));
      score += 1.5 + 3 * Math.min(primaryExact, 2) + 0.75 * Math.min(exactTopics.length - primaryExact, 2) - Math.min(1.5, 0.5 * unasked.filter((t) => !CONTEXT_TOPICS.has(t)).length + 0.25 * unasked.filter((t) => CONTEXT_TOPICS.has(t)).length) + Math.min(4, rare / 3);
      // After neoadjuvant chemotherapy with the nodes cleared: the claims about that setting, not the ones about surgery first.
      // Distinguish safety from the probability of achieving a pregnancy,
      // and searches for ongoing trials from extrapolations about benefit.
      if (wantAbsence && c.kind === "absence" && c.ongoingTrials?.length && c.modelCited) score += 1.5;
      if (residualNodes && c.strata?.postNeoadjuvantPathNodes) score += 2.5;
      if (nodalResponse && c.phase?.length) score += c.phase.some((v) => /neoadjuvant/.test(v)) ? 2.5 : -2.5;
      // Leaving something out is shown safe, or not, by a result that found no difference or noninferiority.
      // When the question asks whether radiotherapy can be omitted, fractionation-schedule comparisons rank below omission trials.
      if (omission && !topics.has("hypofractionated-radiotherapy") && claimTopics.includes("hypofractionated-radiotherapy")) score -= 2;
      if (omission && c.kind === "effect" && /\bnot? (?:significantly )?(?:improv|differ|inferior|reduc|longer|higher|lower)|\bno (?:significant |clear |demonstrated )?(?:benefit|difference|improvement)|\bnon-?inferior|\bwithout it\b/i.test(c.statement)) score += 1;
    }
    // A claim about more drugs than the question named is about something else too.
    if (allDrugs) score -= 0.5 * Math.min(2, c.drugs.length - drugHits);
    // One drug named and no trial: a claim whose own intervention adds a drug the question never mentioned is about another regimen.
    if (D.length === 1 && !T.length && !trialHit) score -= Math.min(2, (c.core ?? c.drugs).filter((d) => !drugs.has(d)).length);
    // The claim that is the head-to-head comparison the pair resolved to.
    if (directClaims.has(c.id)) score += 4;
    // A drug in a setting, or whether a procedure can be omitted, asks about a decision.
    // For other procedure questions (distance, timing, etc.), leave the specific result first.
    const decisionQuestion = (D.length === 1 && (settingCue || /\bsurvival\b/.test(text))) || (!D.length && topicOk && omission);
    if (c.modelCited && !T.length && decisionQuestion) score += 1.5;
    // Giving or comparing the named drugs itself, not merely mentioning them; and, between claims of one trial, the one with more lines.
    const core = c.core ?? c.drugs;
    if (D.length >= 2 && D.every((d) => core.includes(d))) score += 1.5;
    score += Math.min(c.lines, 10) / 20;
    // A claim that names every drug asked about answers "has anyone compared or combined these": an absence of a trial or
    // a measure of the harms of giving them together is the direct answer, so it ranks above a claim about one of them.
    // Asked without any of those words, two drugs are asked about as a comparison: a trial that compared them, or what each
    // rests on, is shown beside the absence claim and is not crowded out by it.
    const combining = wantAbsence || sequence;
    if (c.kind === "absence") score += allDrugs ? (combining ? 3.5 : 2.5) : combining ? 2 : topicOk ? (wantAbsence || omission ? 1.5 : 0) : -0.5;
    else if (c.kind === "safety") score += allDrugs && (!trialHit || safetyAsked) ? (combining ? 1 : 2) : 0;
    else if (c.kind === "effect") score += wantAbsence ? 0 : 0.5;
    // For a named trial, efficacy takes precedence over the generic combination safety bonus unless safety was asked.
    // Prefer the trial's model-cited and updated estimates when the question leaves the endpoint open.
    if ((trialHit || (T.length && D.length >= 2 && allDrugs)) && !safetyAsked && c.kind === "effect") {
      score += (efficacyAsked ? 2 : 1.5) + (c.modelCited ? 1 : 0);
      if (c.heads.some(id => T.includes(p.superByHead.get(id)?.trialId ?? ""))) score += 0.5;
    }
    if (afterPcr && c.strata?.pathologicResponse?.includes("pcr")) score += 2;
    if (neoOriented && c.phase?.includes("neoadjuvant")) score += c.phase.includes("post-neoadjuvant") ? -0.25 : 0.75;
    // Quality-of-life and other patient-reported claims answer a question that asks for them.
    if (!asksQuality && /\bquality of life\b|\bpatient[- ]reported\b/i.test(c.statement)) score -= 1.5;
    if (endpointHints.size && c.endpoints.length && !endpointMatch(c)) score -= 2;
    scored.push({ c, score });
  }
  scored.sort((a, b) => b.score - a.score || a.c.id.localeCompare(b.c.id));
  // A question that names a trial is about that trial's own claims; no claim of another trial stands beside them.
  const ofTrial = T.length ? scored.filter((s) => T.some((t) => s.c.trials.includes(t))) : [];
  // ...unless it also names drugs that none of that trial's claims gives and another claim does ("can carboplatin and
  // docetaxel with pembrolizumab replace KEYNOTE-522"): the trial is what the combination is measured against.
  const givesAll = (s: Scored) => D.every((d) => s.c.drugs.includes(d));
  const beyondTrial = D.length >= 2 && ofTrial.length > 0 && !ofTrial.some(givesAll) && scored.some((s) => !ofTrial.includes(s) && givesAll(s));
  // When the entire alternative regimen is present, a partial match can
  // put the comparator's own subgroup results back on the card.
  const pairs = beyondTrial ? scored.filter(givesAll) : [];
  const ranked = beyondTrial && pairs.length ? pairs : ofTrial.length && !beyondTrial ? ofTrial : scored;
  // A question that names an endpoint gets the claims about it when there are any.
  const withEndpoint = ranked.filter((s) => endpointMatch(s.c));
  const matching = endpointHints.size && withEndpoint.length ? withEndpoint : ranked;
  // For procedure safety, the rate of achieving the procedure's goal
  // (e.g. pregnancy after interruption) cannot answer the safety question. A question
  // about leaving something out keeps the outcome and no-trial claims: they answer it.
  const safety = safetyAsked && !omission && !D.length && !T.length && topicAsked
    ? matching.filter(s => s.c.kind === "safety") : [];
  const endpointPool = safety.length ? safety : matching;

  // One card tells one population's story. A claim that is a subgroup of a broader claim of the same trial, a stratum
  // that a better-supported sibling stratum contradicts, or a result from another phase of the trial than the card's
  // lead, is set aside (and listed in `otherPopulations`) unless the question names its stratum or its phase.
  const setAside: Scored[] = [];
  const subgroupDims = new Set<string>();
  let pool = endpointPool;
  const aside = (s: Scored) => { if (!setAside.includes(s)) setAside.push(s); };
  if (pool.some((s) => s.c.strata)) {
    const askedSubgroup = (x: ReasoningClaim, dims: string[]) => dims.some((d) => named.get(d) && x.strata?.[d]?.some((v) => named.get(d)!.has(v)));
    for (const x of pool) {
      if (x.c.kind === "absence" || !x.c.trials.length) continue;
      for (const y of pool) {
        if (y === x || y.c.kind !== x.c.kind || !sharesTrial(x.c, y.c) || !x.c.endpoints.some((e) => y.c.endpoints.includes(e))) continue;
        // Fewer recorded strata cannot make a result for just one phase (e.g. after neoadjuvant
        // therapy) broader than a result that also covers patients who had surgery first.
        if (y.c.phase?.length && x.c.phase?.some(phase => !y.c.phase!.includes(phase))) continue;
        // When the question asks about a receptor subtype (e.g., TNBC), a broader all-comers ITT claim must not hide the subtype claim.
        if (receptors.size && x.c.receptor?.length && (y.c.receptor?.length ?? Infinity) > x.c.receptor.length) continue;
        // A secondary all-comers analysis can include the trial's primary population
        // (CheckMate 214). Keep the decision model's better-supported estimate in contention.
        if (x.c.modelCited && !y.c.modelCited && (x.score > y.score || TIER_ORDER[x.c.tier] < TIER_ORDER[y.c.tier])) continue;
        const dims = narrowerDims(x.c.strata, y.c.strata);
        // A subgroup the question's own words reach (more of them than the broader claim shares) is what was asked.
        if (!dims.length || askedSubgroup(x.c, dims) || rawOverlap(x.c) > rawOverlap(y.c)) continue;
        aside(x); dims.forEach((d) => subgroupDims.add(d));
        break;
      }
    }
    // Compare the competing populations on the lead endpoint first. A
    // stronger PFS result does not establish better evidence for OS.
    const leadEndpoints = pool[0]?.c.endpoints ?? [];
    const onLead = (s: Scored) => Number(s.c.endpoints.some(e => leadEndpoints.includes(e)));
    const strength = (a: Scored, b: Scored) => onLead(b) - onLead(a) || TIER_ORDER[a.c.tier] - TIER_ORDER[b.c.tier] || b.c.lines - a.c.lines;
    const kept: Scored[] = [];
    for (const x of [...pool].filter((s) => !setAside.includes(s)).sort((a, b) => strength(a, b) || b.score - a.score || a.c.id.localeCompare(b.c.id))) {
      const beaten = EVIDENCE_KINDS.has(x.c.kind) && kept.some((k) => EVIDENCE_KINDS.has(k.c.kind) && sharesTrial(k.c, x.c) && strataConflict(k.c.strata, x.c.strata) && strength(k, x) < 0 && rawOverlap(x.c) <= rawOverlap(k.c));
      if (beaten) aside(x); else kept.push(x);
    }
    pool = pool.filter((s) => !setAside.includes(s));
  }
  if ((T.length || pool[0]?.c.kind === "absence") && !settingCue && pool.length) {
    const lead = pool[0].c.phase;
    if (lead?.length) for (const x of pool) if (x.c.phase?.length && !x.c.phase.some((v) => lead.includes(v))) aside(x);
    pool = pool.filter((s) => !setAside.includes(s));
  }
  const top = pool.length ? pool[0].score : 0;
  // Some trials compare multiple regimens containing the named drug.
  // Keep a secondary arm with a different added drug off the lead arm's
  // card unless the question explicitly asks about the combination.
  const regimen = (c: ReasoningClaim) => c.core ?? c.drugs;
  const leadDrugs = pool.length ? regimen(pool[0].c) : [];
  const oneArm = T.length === 1 && D.length === 1 && leadDrugs.includes(D[0]);
  // A trial's measured outcome does not establish its extrapolation
  // to an unasked subgroup (for example a different performance status).
  const measured = T.length === 1 && pool[0]?.c.headPmids.length;
  const near = pool.filter(s => s.score >= top - 3 &&
    !(measured && s.c.kind === "translation" && !s.c.headPmids.length && strataConflict(pool[0].c.strata, s.c.strata)) &&
    (!oneArm || !regimen(s.c).some(d => !leadDrugs.includes(d))));
  let chosen = near.slice(0, CARD_CLAIMS);
  // Two named trials ("CheckMate 214 against CheckMate 9ER") are each given their strongest claim before either is given a second.
  if (T.length >= 2) {
    const firsts = unique(T.map((t) => pool.find((s) => s.c.trials.includes(t))).filter((s): s is Scored => !!s));
    chosen = [...firsts, ...near.filter((s) => !firsts.includes(s))].slice(0, CARD_CLAIMS).sort((a, b) => b.score - a.score || a.c.id.localeCompare(b.c.id));
  }
  // A question that did not ask whether anyone has tested something is not answered by absence claims alone, when a claim
  // that gives or compares what it names is there to be shown.
  if (!wantAbsence && (!T.length || beyondTrial) && D.length >= 2 && chosen.length && chosen.every((s) => s.c.kind === "absence")) {
    const direct = pool.find((s) => s.c.kind !== "absence" && (directClaims.has(s.c.id) || D.filter((d) => s.c.drugs.includes(d)).length >= 2));
    if (direct) chosen = [...chosen.slice(0, CARD_CLAIMS - 1), direct];
  }
  const claims = chosen.map((s) => s.c);
  // Use relevance order for the limited number of alternative populations.
  // Elimination order reflects the sequence of filters, not the question.
  const otherPopulations = setAside.sort((a, b) => b.score - a.score).map((s) => s.c).filter((c) => !claims.includes(c)).slice(0, CARD_CLAIMS);
  // An open question about a stratum the card is not about: one that contradicts the claims shown, or that is restricted to
  // a subgroup the card set aside, when the question named neither.
  const cardStrata = (d: string) => new Set(claims.flatMap((c) => c.strata?.[d] ?? []));
  const questionOk = (q: ReasoningClaim) => !contradictsNamed(q.strata, named) && Object.entries(q.strata ?? {}).every(([d, vals]) => {
    if (named.has(d)) return true;
    const have = cardStrata(d);
    return have.size ? vals.some((v) => have.has(v)) : !subgroupDims.has(d);
  });

  // A comparison no claim speaks to directly (or only an absence claim states no RCT exists) still shows what each side
  // rests on, from its own trials, in the comparison's setting. A comparison with nothing at all to show is dropped.
  let optionClaims: ReasoningClaim[] = [];
  // Also when the claims shown are only absences (or, for non-absence questions, extrapolations from one option to the
  // other), or when a pairwise choice names an option drug with no non-absence claim shown: no claim then says what
  // each option rests on, and the card must not leave it at "nobody has tested this".
  const missingPairwiseDrug = pairwise && D.some((d) => !claims.some((c) => c.kind !== "absence" && (c.core ?? c.drugs).includes(d)));
  if (comparisons.length && (!claims.length || claims.every((c) => c.kind === "absence") || (!wantAbsence && claims.every((c) => c.kind === "absence" || c.kind === "translation")) || missingPairwiseDrug)) {
    const c0 = comparisons[0];
    const sameSetting = (c: ReasoningClaim) => c.cancer === c0.cancer && receptorOk(c.receptor) && phaseOk(c.phase) && strataOk(c) && stratumOk(c)
      && (!c.phase || !c0.phase || c.phase.some((v) => c0.phase!.includes(v)));
    const bestFor = (mine: string[], theirs: string[]) => index.claims
      .filter((c) => sameSetting(c) && c.kind !== "absence" && mine.every((d) => (c.core ?? c.drugs).includes(d)) && !theirs.some((d) => c.drugs.includes(d)))
      .map((c) => ({ c, score: overlap(c) + (endpointMatch(c) ? 1 : 0) + (c.kind === "effect" ? 1 : 0) + (c.endpoints.includes("overall-survival") ? 0.5 : 0) + Math.min(c.lines, 10) / 20 - (c.drugs.length - mine.length) * 0.25 }))
      // A derived envelope has no publication of its own. Prefer the
      // published estimate that grounds this side of the comparison.
      .sort((a, b) => Number(!!b.c.headPmids.length) - Number(!!a.c.headPmids.length) || b.score - a.score || a.c.id.localeCompare(b.c.id))[0]?.c;
    // A choice among three drugs gives each drug its own claim; a pair of options gives each side its own.
    const sides: Array<[string[], string[]]> = pairwise ? D.map((d): [string[], string[]] => [[d], D.filter((x) => x !== d)]) : [[c0.drugsA, c0.drugsB], [c0.drugsB, c0.drugsA]];
    optionClaims = unique(sides.map(([mine, theirs]) => bestFor(mine, theirs)).filter((c): c is ReasoningClaim => !!c));
    const verdict = c0.untestedWarning?.claims.length || c0.safetyClaims?.length || c0.headToHeadClaims.length;
    if (!claims.length && !optionClaims.length && !verdict) comparisons = [];
  }

  if (!claims.length && !comparisons.length) return undefined;

  const shown = unique([...D, ...claims.flatMap((c) => c.drugs.filter((d) => D.includes(d)))]);
  // The latest data cut of each trial the card is about whose headline result a later cut replaced.
  const outcomeTrials = unique([...T, ...claims.flatMap((c) => c.trials), ...optionClaims.flatMap((c) => c.trials)]).filter((t) => index.outcomes?.[t]).slice(0, CARD_SETTINGS + 1);
  const outcomes = outcomeTrials.map((trialId) => outcomeFor(index, trialId)!);

  const ids = unique([...shown, ...T, ...C, ...outcomeTrials, ...[...claims, ...optionClaims].flatMap((c) => [...c.drugs, ...c.trials, c.cancer]), ...comparisons.flatMap((c) => [...c.drugsA, ...c.drugsB, c.cancer])]);
  const names: Record<string, string> = {};
  for (const id of ids) if (index.names[id]) names[id] = index.names[id];

  const notes = unique(claims.flatMap((c) => [
    ...c.heads.slice(0, 2).map((h) => p.superByHead.get(h)).filter((x): x is ReasoningSupersession => !!x).map((x) => latestCut(x, index.names[x.trialId])),
    // A claim's note may hold several sentences; two claims citing the same earlier report say it once.
    ...(c.supersededNote ? c.supersededNote.split(/(?<=\.)\s+(?=Cites the )/) : []),
  ]));
  const basis: ReasoningCard["basis"] = comparisons.length ? "comparison" : claims.length && claims.every((c) => c.kind === "absence") ? "absence" : "standing";
  return {
    basis,
    matched: { drugs: shown, trials: T, cancers: C, ...(topicAsked && claims.some((c) => c.topics?.some((t) => topics.has(t))) ? { topics: [...topics].filter((t) => claims.some((c) => c.topics?.includes(t))) } : {}) },
    names,
    claims,
    questions: claims.flatMap((c) => c.openQuestions).filter((id, i, a) => a.indexOf(id) === i && !claims.some((c) => c.id === id))
      .map((id) => p.byId.get(id)).filter((c): c is ReasoningClaim => !!c && phaseOk(c.phase) && strataOk(c) && receptorOk(c.receptor) && questionOk(c)).slice(0, 2),
    ...(comparisons.length ? { comparison: comparisons[0] } : {}),
    ...(optionClaims.length && comparisons.length ? { optionClaims } : {}),
    ...(comparisons.length > 1 ? { otherComparisons: comparisons.slice(1, 1 + CARD_SETTINGS) } : {}),
    ...(otherPopulations.length ? { otherPopulations } : {}),
    openDefeaters: uniqueBy(claims.flatMap((c) => c.openDefeaters), (d) => d.id),
    ongoingTrials: unique([...claims.flatMap((c) => c.ongoingTrials), ...comparisons.slice(0, 1 + CARD_SETTINGS).flatMap((c) => c.untestedWarning?.claims ?? []).flatMap((id) => p.byId.get(id)?.ongoingTrials ?? [])]),
    ...(notes.length ? { supersessionNote: notes.join(" ") } : {}),
    ...(outcomes.length ? { outcomes } : {}),
  };
}

function outcomeFor(index: ReasoningAskIndex, trialId: string): NonNullable<ReasoningCard["outcomes"]>[number] | undefined {
  const o = index.outcomes?.[trialId];
  if (!o) return undefined;
  const note = updatedCutNote(o, index.names[trialId]);
  return { trialId, ...o, ...(note ? { updatedNote: note } : {}) };
}

/**
 * The card with the latest data cut of every trial Ask's answer is about added to it: `trialIds` are the trial records
 * the question named, as Ask resolved them. Ask's answer for a trial quotes the trial record's own summary, which can
 * trail a later cut (KATHERINE's 0.50, replaced by 0.54); the head cut is shown beside it, and the sentence saying the
 * summary is behind, whether or not the claims matched. A question Ask reads as a definition, an approval or a cost
 * gets nothing added, as it gets no card.
 */
export function withTrialOutcomes(card: ReasoningCard | undefined, trialIds: readonly string[], index: ReasoningAskIndex, opts: { intent?: string } = {}): ReasoningCard | undefined {
  if (opts.intent && SKIP_INTENTS.has(opts.intent)) return card;
  const have = new Set(card?.outcomes?.map((o) => o.trialId) ?? []);
  const add = unique(trialIds).filter((t) => !have.has(t)).map((t) => outcomeFor(index, t)).filter((o): o is NonNullable<typeof o> => !!o);
  if (!add.length) return card;
  const outcomes = [...(card?.outcomes ?? []), ...add].slice(0, CARD_SETTINGS + 1);
  const names = { ...(card?.names ?? {}) };
  for (const o of add) if (index.names[o.trialId]) names[o.trialId] = index.names[o.trialId];
  if (card) return { ...card, names, outcomes };
  return {
    basis: "latest-cut", matched: { drugs: [], trials: add.map((o) => o.trialId), cancers: [] }, names,
    claims: [], questions: [], openDefeaters: [], ongoingTrials: [], outcomes,
  };
}

/**
 * The sentence that says OnCo's own summary of a trial quotes a cut a later one replaced: the stale figure and its year,
 * and the latest figure with its year. Undefined when the summary prints nothing stale.
 */
export function updatedCutNote(o: ReasoningTrialOutcome, trialName?: string): string | undefined {
  if (!o.stale?.length) return undefined;
  const heads = unique(o.stale.map((x) => x.head));
  const parts = heads.map((h) => {
    const head = o.cuts[h];
    const old = o.stale!.filter((x) => x.head === h).map((x) => `${x.figure}${x.year ? ` (${x.year} report)` : ""}`);
    const latest = head ? `${head.endpoint.toLowerCase()} ${head.figure}${head.year ? ` in ${head.year}` : ""}` : "a later figure";
    return `${old.join(" and ")}, where the latest cut gives ${latest}`;
  });
  return `Updated data cut: OnCo's summary of ${trialName ?? "this trial"} still quotes ${parts.join("; and ")}.`;
}

/** The sentence that says which cut of a result is shown: the newest, with the paper and year, and how many earlier ones it replaces. */
export function latestCut(s: ReasoningSupersession, trialName?: string): string {
  const when = s.headYear ? `${s.headYear}, PMID ${s.headPmid}` : `PMID ${s.headPmid}`;
  return `Latest cut${trialName ? ` of ${trialName}` : ""} (${when}): ${s.headline}. ${s.earlierCount} earlier cut${s.earlierCount > 1 ? "s" : ""} of this estimate ${s.earlierCount > 1 ? "are" : "is"} replaced and not shown.`;
}

function uniqueBy<T>(xs: readonly T[], key: (x: T) => string): T[] {
  const seen = new Set<string>(); const out: T[] = [];
  for (const x of xs) { const k = key(x); if (!seen.has(k)) { seen.add(k); out.push(x); } }
  return out;
}

/* ------------------------------------------------------------------ cancer shards */

export const REASONING_MANIFEST_URL = "/api/v1/ask-reasoning/manifest.json";
export const reasoningShardUrl = (file: string) => `/api/v1/ask-reasoning/${file}`;

/** What one cancer contributes to the index: its claims, the comparisons of its decision models, and what those cite. */
export type ReasoningAskShard = {
  version: 1;
  cancer: string;
  claims: ReasoningClaim[];
  comparisons: ReasoningComparison[];
  supersessions: ReasoningSupersession[];
  outcomes: Record<string, ReasoningTrialOutcome>;
  /** Display names for the ids this shard mentions. */
  names: Record<string, string>;
};

/**
 * The part of the index every question needs, and the map to the rest: lookup terms, drug classes and the cancers each
 * topic belongs to, with, for every cancer, the file that holds its claims and the drugs, trials and topics in it, so a
 * question can fetch the one or two shards it can possibly be answered from.
 */
export type ReasoningAskManifest = {
  version: 1;
  built?: string;
  terms: ReasoningTerm[];
  classes: Record<string, string[]>;
  topicCancers?: Record<string, string[]>;
  /** Names no shard mentions (a decision model with no pair to compare). */
  names: Record<string, string>;
  /** The decision models in the order the index lists their comparisons. */
  modelOrder: string[];
  shards: Record<string, { file: string; claims: number; comparisons: number; bytes?: number; drugs: string[]; trials: string[]; topics: string[] }>;
};

/** The index the shards and the manifest were cut from. Shards a question does not need may be left out; the index is then partial. */
export function mergeReasoningShards(manifest: ReasoningAskManifest, shards: readonly ReasoningAskShard[]): ReasoningAskIndex {
  const byCompare = (a: string, b: string) => a.localeCompare(b);
  const claims = shards.flatMap((s) => s.claims).sort((a, b) => byCompare(a.id, b.id));
  const order = new Map(manifest.modelOrder.map((m, i) => [m, i]));
  const comparisons = shards.flatMap((s) => s.comparisons).map((c, i) => ({ c, i })).sort((a, b) => (order.get(a.c.modelId) ?? 0) - (order.get(b.c.modelId) ?? 0) || a.i - b.i).map((x) => x.c);
  const supersessions = uniqueBy(shards.flatMap((s) => s.supersessions), (x) => x.headResultId).sort((a, b) => byCompare(a.headResultId, b.headResultId));
  const outcomes: Record<string, ReasoningTrialOutcome> = {};
  for (const trial of [...new Set(shards.flatMap((s) => Object.keys(s.outcomes)))].sort()) outcomes[trial] = shards.find((s) => s.outcomes[trial])!.outcomes[trial];
  const names: Record<string, string> = { ...manifest.names };
  for (const s of shards) Object.assign(names, s.names);
  return {
    version: 1, ...(manifest.built ? { built: manifest.built } : {}), terms: manifest.terms, names, classes: manifest.classes,
    ...(manifest.topicCancers ? { topicCancers: manifest.topicCancers } : {}), claims, comparisons, supersessions, outcomes,
  };
}

const manifestTerms = new WeakMap<ReasoningAskManifest, PreparedTerm[]>();

/**
 * The cancers whose shards a question can be answered from: the cancers it names, the cancers a topic it names belongs to,
 * and every cancer holding a drug or a trial it names. `namedIds` are the records Ask itself resolved. A shard left out
 * holds no claim or comparison the matcher could show for the question, so the card is the one the whole index gives.
 */
export function selectReasoningShards(question: string, namedIds: readonly string[], manifest: ReasoningAskManifest): string[] {
  let terms = manifestTerms.get(manifest);
  if (!terms) { terms = preparedTerms(manifest.terms); manifestTerms.set(manifest, terms); }
  const tokens = tokensOf(question);
  const hits = scanTerms(tokens, terms.filter((t) => t.kind !== "topic"));
  const topics = scanTerms(tokens, terms.filter((t) => t.kind === "topic"));
  const named = new Set(hits.filter((h) => h.kind === "cancer" && h.id !== OTHER_CANCER).map((h) => h.id));
  const drugs = new Set([...hits.filter((h) => h.kind === "drug").map((h) => h.id), ...namedIds]);
  const trials = new Set([...hits.filter((h) => h.kind === "trial").map((h) => h.id), ...namedIds]);
  const topicIds = new Set(topics.map((h) => h.id));
  const out = new Set<string>(named);
  for (const [cancer, s] of Object.entries(manifest.shards)) {
    if (s.drugs.some((d) => drugs.has(d)) || s.trials.some((t) => trials.has(t)) || s.topics.some((t) => topicIds.has(t))) out.add(cancer);
  }
  return [...out].filter((c) => manifest.shards[c]).sort();
}

let manifestCache: Promise<ReasoningAskManifest | null> | null = null;
const shardCache = new Map<string, Promise<ReasoningAskShard | null>>();
const mergedCache = new Map<string, ReasoningAskIndex>();

async function fetchJson<T>(url: string): Promise<T | null> {
  const r = await fetch(url);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Ask reasoning ${url} HTTP ${r.status}`);
  return (await r.json()) as T;
}

/**
 * Browser loader for the sharded index: the manifest, then only the cancer shards the question can be answered from.
 * Null means the sharded files are absent or unavailable, and the caller may fall back to `loadReasoningAskIndex`.
 */
export async function loadReasoningAskIndexFor(question: string, namedIds: readonly string[] = []): Promise<ReasoningAskIndex | null> {
  try {
    manifestCache ??= Promise.resolve().then(() => fetchJson<ReasoningAskManifest>(REASONING_MANIFEST_URL)).then((m) => (m?.version === 1 ? m : null));
    const manifest = await manifestCache;
    if (!manifest) return null;
    const wanted = selectReasoningShards(question, namedIds, manifest);
    const key = wanted.join(",");
    const held = mergedCache.get(key);
    if (held) return held;
    const loaded = await Promise.all(wanted.map((c) => {
      const file = manifest.shards[c].file;
      let one = shardCache.get(file);
      if (!one) { one = fetchJson<ReasoningAskShard>(reasoningShardUrl(file)); shardCache.set(file, one); }
      return one.catch((e) => { shardCache.delete(file); throw e; });
    }));
    if (loaded.some((s) => !s)) return null;
    const merged = mergeReasoningShards(manifest, loaded as ReasoningAskShard[]);
    mergedCache.set(key, merged);
    return merged;
  } catch {
    manifestCache = null;
    return null;
  }
}

/* ------------------------------------------------------------------ browser loader */

let cache: Promise<ReasoningAskIndex | null> | null = null;

/**
 * Browser loader for the optional index. Null means absent or unavailable, and Ask answers exactly as it did before.
 * A missing build (404) is remembered; a failed load may be retried.
 */
export function loadReasoningAskIndex(): Promise<ReasoningAskIndex | null> {
  if (!cache) {
    cache = Promise.resolve().then(() => fetch(REASONING_INDEX_URL)).then(async (r) => {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Ask reasoning index HTTP ${r.status}`);
      const body = (await r.json()) as ReasoningAskIndex;
      return body?.version === 1 ? body : null;
    }).catch(() => { cache = null; return null; });
  }
  return cache;
}
