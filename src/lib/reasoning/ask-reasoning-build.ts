import { armsOf } from "./argument-schema";
import type { ArgumentGraph, Claim } from "./argument";
import type { DecisionModel } from "./decision";
import { interventionDrugs, interventionKind, type InterventionItem } from "./intervention";
import { combinationMemo, combinationWarningsFor } from "./reasoner";
import { headlineFor, type OutcomeCorpus } from "./trial-outcomes";
import { ASK_ALIASES } from "../ask-lexicon";
import { effectTimeText } from "../effect-time";
import {
  OTHER_CANCER, normalise, preparedTerms, scanTerms, tokensOf,
  type ReasoningAskIndex, type ReasoningAskManifest, type ReasoningAskShard, type ReasoningClaim, type ReasoningComparison, type ReasoningKind, type ReasoningSupersession, type ReasoningTerm, type ReasoningTrialOutcome,
} from "../ask-reasoning";

/**
 * Distils the argument graph into the compact index Ask OnCo reads (src/lib/ask-reasoning.ts). Server and build time
 * only: it takes the graph, the decision models and the corpus as arguments, and a browser bundle that imports the
 * matcher never reaches this file. A trial's headline result at its latest cut is the trial-outcome engine's
 * (src/lib/reasoning/trial-outcomes.ts), read for the graph and corpus passed in.
 *
 * Nothing in the index is written by hand. Tiers and ledgers are `ArgumentGraph.gradeClaim`; the pairs are
 * `compareOptions` read for each model's own situation, with the combination warnings of `validatePlan`; the latest
 * cut of a result is the end of its `supersedes` chain; ongoing trials are those a claim's registry searches recorded.
 */

/** The fields of a corpus record the builder reads. `graph()` satisfies it. */
export type CorpusEntity = { id: string; kind: string; name: string; aka?: string[]; brand?: string; code?: string; nct?: string; technologies?: string[]; year?: number; pmid?: string };
export type ReasoningCorpus = { get(id: string): CorpusEntity | undefined; kind(k: string): CorpusEntity[] };

/** A phrase for one cut of a trial a reader can follow: "the 2023 report of ADAURA (PMID 37272535)". */
function cutPhrase(g: ArgumentGraph, resultId: string, trialName: string | undefined, paperYear: ReadonlyMap<string, number>): string {
  const pmid = g.results.get(resultId)?.pmid;
  const year = pmid ? paperYear.get(pmid) : undefined;
  return `the ${year ? `${year} ` : ""}report${trialName ? ` of ${trialName}` : ""}${pmid ? ` (PMID ${pmid})` : ""}`;
}

/** Claim kinds the card can show. Practice claims quote a guideline or a label and carry no certainty of evidence. */
const SHOWN_KINDS = new Set<Claim["kind"]>(["effect", "absence", "safety", "rate", "prognosis", "translation"]);
const cap = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);
const unique = <T,>(xs: readonly T[]): T[] => [...new Set(xs)];
const sortedKey = (xs: readonly string[]) => unique(xs).sort().join("+");

/**
 * Procedures, radiotherapy schedules, monitoring strategies and biomarkers a question can be about without naming a drug
 * or a trial. Each topic is an id and the phrases a question or a claim says it with (normalised as the matcher
 * normalises them: lower case, a hyphen is a space). A phrase that names two topics is dropped, never guessed.
 *
 * A claim's topics are these phrases found in its statement, plus its interventions that are not drugs (a mastectomy, a
 * course of radiotherapy, a ctDNA-guided strategy): an intervention this table does not cover becomes a topic of its own,
 * spelled out from its id. Nothing here names a cancer; the cancers of a topic are the cancers of the claims that carry it.
 */
export const TOPICS: ReadonlyArray<readonly [id: string, phrases: readonly string[]]> = [
  ["nipple-sparing-mastectomy", ["nipple sparing mastectomy", "nipple sparing", "nipple preserving mastectomy", "nipple preservation", "nipple areola sparing mastectomy", "nsm"]],
  ["skin-sparing-mastectomy", ["skin sparing mastectomy", "skin sparing"]],
  ["contralateral-prophylactic-mastectomy", ["contralateral prophylactic mastectomy", "contralateral mastectomy", "contralateral surgery", "bilateral mastectomy", "prophylactic mastectomy", "risk reducing mastectomy", "cpm"]],
  ["mastectomy", ["mastectomy", "total mastectomy", "simple mastectomy"]],
  ["breast-conservation", ["breast conservation", "breast conserving surgery", "breast conserving therapy", "breast conserving", "lumpectomy", "partial mastectomy", "wide local excision"]],
  ["breast-reconstruction", ["breast reconstruction", "implant reconstruction", "immediate reconstruction", "implant based reconstruction"]],
  ["sentinel-node-biopsy", ["sentinel node biopsy", "sentinel lymph node biopsy", "sentinel biopsy", "sentinel lymph node", "sentinel node", "slnb"]],
  ["axillary-dissection", ["axillary dissection", "axillary lymph node dissection", "axillary node dissection", "axillary clearance", "axillary node clearance", "axillary surgery", "completion axillary dissection", "alnd"]],
  ["targeted-axillary-dissection", ["targeted axillary dissection", "targeted axillary"]],
  ["axillary-radiotherapy", ["axillary radiotherapy", "axillary radiation", "axillary irradiation"]],
  ["postmastectomy-radiotherapy", ["postmastectomy radiotherapy", "post mastectomy radiotherapy", "postmastectomy radiation", "post mastectomy radiation", "postmastectomy irradiation", "radiotherapy after mastectomy", "radiation after mastectomy", "chest wall radiotherapy", "chest wall radiation", "chest wall irradiation", "pmrt"]],
  ["regional-nodal-irradiation", ["regional nodal irradiation", "regional node irradiation", "regional nodal radiotherapy", "regional nodal radiation", "nodal irradiation", "regional radiotherapy", "regional irradiation", "regional radiation", "internal mammary irradiation", "rni"]],
  ["tumour-bed-boost", ["tumour bed boost", "tumor bed boost", "radiotherapy boost", "radiation boost", "boost radiotherapy", "boost radiation", "boost dose", "boost to the tumour bed", "boost to the tumor bed", "lumpectomy cavity boost", "boost"]],
  ["hypofractionated-radiotherapy", ["five fractions", "5 fractions", "five fraction", "hypofractionated", "hypofractionation", "ultra hypofractionated", "ultra hypofractionation", "fractionation"]],
  ["whole-breast-irradiation", ["whole breast irradiation", "whole breast radiotherapy", "whole breast radiation", "breast irradiation", "wbi"]],
  ["partial-breast-irradiation", ["partial breast irradiation", "partial breast radiotherapy", "accelerated partial breast", "apbi"]],
  ["ctdna", ["ctdna", "circulating tumour dna", "circulating tumor dna", "cell free dna", "cfdna", "molecular relapse", "liquid biopsy"]],
  ["minimal-residual-disease", ["minimal residual disease", "mrd"]],
  ["intensive-surveillance", ["intensive surveillance", "intensive imaging", "intensive follow up", "intensive monitoring", "intensive systemic surveillance", "surveillance imaging", "imaging surveillance", "follow up imaging", "surveillance mri", "breast mri surveillance", "surveillance mammography", "mammography surveillance"]],
  ["active-surveillance", ["active surveillance", "watchful waiting", "expectant management"]],
  ["ovarian-suppression", ["ovarian suppression", "ovarian function suppression", "ovarian protection", "ovarian function", "ovarian failure", "premature ovarian insufficiency", "gnrh agonist", "gnrha"]],
  ["fertility-preservation", ["fertility preservation", "fertility", "oocyte cryopreservation", "embryo cryopreservation", "cryopreservation"]],
  ["pregnancy-after-cancer", ["pregnancy", "pregnant", "become pregnant", "conceive", "conception", "breastfeeding"]],
  ["endocrine-interruption", ["interrupt endocrine therapy", "interrupting endocrine therapy", "interruption of endocrine therapy", "pause endocrine therapy", "pausing endocrine therapy", "endocrine interruption", "temporary interruption"]],
  ["car-t", ["car t", "car t cell", "car t cells", "car t cell therapy", "chimeric antigen receptor"]],
  ["autologous-transplant", ["autologous transplant", "autologous transplantation", "autologous stem cell transplant", "autologous stem cell transplantation", "autologous stem cell", "asct"]],
  ["radical-prostatectomy", ["radical prostatectomy", "prostatectomy"]],
  ["salvage-radiotherapy", ["salvage radiotherapy", "salvage radiation"]],
  ["radical-cystectomy", ["radical cystectomy", "cystectomy", "bladder preservation", "bladder sparing", "trimodality therapy"]],
  ["watch-and-wait", ["watch and wait", "organ preservation", "non operative management"]],
  ["total-neoadjuvant-therapy", ["total neoadjuvant therapy", "total neoadjuvant treatment", "short course radiotherapy", "short course radiation"]],
  ["cholecystectomy", ["cholecystectomy", "radical cholecystectomy", "gallbladder removal"]],
  ["lobectomy", ["lobectomy", "segmentectomy", "sublobar resection", "wedge resection"]],
  ["nephrectomy", ["cytoreductive nephrectomy", "nephrectomy"]],
  ["cytoreductive-surgery", ["cytoreductive surgery", "interval debulking", "debulking surgery", "debulking", "hipec"]],
  ["tumour-treating-fields", ["tumour treating fields", "tumor treating fields", "ttfields"]],
  ["stereotactic-radiotherapy", ["stereotactic body radiotherapy", "stereotactic radiotherapy", "stereotactic radiosurgery", "stereotactic radiation", "sbrt"]],
  ["mohs-surgery", ["mohs surgery", "mohs micrographic surgery", "mohs", "curettage"]],
  ["extent-of-resection", ["extent of resection", "gross total resection", "re resection", "repeat resection", "reoperation"]],
  ["completion-lymph-node-dissection", ["completion lymph node dissection", "completion dissection"]],
];

/** Interventions that are not procedures or schedules; they never become a topic of their own. */
const NOT_A_TOPIC = /chemotherapy|systemic-therapy|endocrine-therapy|immunotherapy/;
const spelled = (id: string) => id.replace(/-/g, " ");

/** Lookup rows for the topics: one row per phrase, a phrase that names two topics dropped. */
export function topicTermRows(extra: ReadonlyArray<readonly [string, readonly string[]]> = []): ReasoningTerm[] {
  const owner = new Map<string, Set<string>>();
  for (const [id, phrases] of [...TOPICS, ...extra]) for (const ph of phrases) { const n = normalise(ph); (owner.get(n) ?? owner.set(n, new Set()).get(n)!).add(id); }
  return [...owner].filter(([, ids]) => ids.size === 1).map(([n, ids]): ReasoningTerm => [n, "topic", [...ids][0]]);
}

/** Scan thousands of statements against a fixed vocabulary. Only phrases whose first token occurs
 * can match. Restore the original longest-first order before resolving overlaps and shared names. */
function statementScanner(rows: ReasoningTerm[]) {
  const terms = preparedTerms(rows);
  const byFirst = new Map<string, number[]>();
  const add = (word: string, i: number) => {
    const list = byFirst.get(word);
    if (list) list.push(i);
    else byFirst.set(word, [i]);
  };
  terms.forEach(({ tokens }, i) => {
    add(tokens[0], i);
    // scanTerms accepts a plural only on the last token.
    if (tokens.length === 1) add(tokens[0] + "s", i);
  });
  return (tokens: string[]) => {
    const candidates = new Set<number>();
    for (const word of tokens) {
      const list = byFirst.get(word);
      if (list) for (let k = 0; k < list.length; k++) candidates.add(list[k]);
    }
    if (!candidates.size) return [];
    const ordered = candidates.size === 1 ? [terms[[...candidates][0]]] : [...candidates].sort((a, b) => a - b).map(i => terms[i]);
    return scanTerms(tokens, ordered);
  };
}

/** Phrases a record is called by: its name, aliases, brand, code and the curated Ask aliases, each with a parenthetical abbreviation split out. */
function phrasesOf(e: CorpusEntity | undefined, id: string): string[] {
  const raw = [e?.name, ...(e?.aka ?? []), ...(e?.brand?.split(/[,;/]/) ?? []), ...(e?.code?.split(/[,;]/) ?? []), ...(ASK_ALIASES[id] ?? [])].filter((x): x is string => !!x);
  const out: string[] = [];
  for (const r of raw) {
    const bare = r.replace(/\s*\([^)]*\)\s*/g, " ").trim();
    out.push(bare);
    for (const m of r.matchAll(/\(([^)]+)\)/g)) {
      if (!/^phase\s*(?:[0-4]|i{1,3}|iv)(?:\s*[/\-–]\s*(?:[0-4]|i{1,3}|iv))?[a-b]?$/i.test(m[1].trim())) out.push(m[1]);
    }
    // A record that goes by several names ("KEYNOTE-024 & KEYNOTE-189", "PAOLA-1 / ENGOT-ov25") is also each of them.
    // Split only outside parentheticals so descriptive subtitles like "(Sweden Cancerome Analysis Network - Breast)" do not leak fragments.
    if (/ \/ | - | & /.test(bare)) out.push(...bare.split(/ \/ | - | & /).map((x) => x.trim()));
  }
  // A trial written with its cooperative group in front ("CCTG CE.6") is also asked about without it ("CE.6").
  for (const x of [...out]) { const m = x.match(GROUP_PREFIX); if (m && /\d/.test(m[1])) out.push(m[1]); }
  return unique(out.map((x) => x.trim()).filter(Boolean));
}

/** Cooperative groups and networks that trial names are written with in front ("CCTG CE.6", "EORTC 26062"). */
const GROUP_PREFIX = /^(?:CCTG|NCIC(?: CTG)?|EORTC|NRG|RTOG|SWOG|ECOG(?:-ACRIN)?|GOG|ENGOT|AGO|GBG|NSABP|CALGB|ACOSOG|JCOG|WJOG|GETUG|UNICANCER|GORTEC|TROG|ANZUP|MRC|NCRI)[ -]+(.+)$/i;
const STOPPY = /^(?:the|a|an|of|and|or|in|for|with|to|trial|study|cancer|drug|therapy)$/;
/** Location, biomarker, target, organ and cancer terms that appear in parentheticals or dash-split subtitles of descriptive registry titles (e.g. "(HER2)", "- Breast") and never name a trial. */
const NOT_A_TRIAL_TERM = /^(?:united kingdom|her2|egfr|alk|ros1|ret|met|kras|braf|brca|brca1|brca2|pdl1|pd l1|msi|msi h|mmr|dmmr|tnbc|nsclc|sclc|dlbcl|cll|aml|mds|cml|all|rcc|hcc|crc|gist|hnscc|cscc|bcc|pcnsl|gtn|nmibc|cup|hr|er|pr|breast|lung|colon|rectal|colorectal|prostate|ovarian|cervical|endometrial|gastric|oesophageal|esophageal|pancreatic|hepatic|liver|renal|kidney|bladder|urothelial|thyroid|brain|glioma|melanoma|sarcoma|myeloma|lymphoma|leukaemia|leukemia|skin|oral|anal|vulvar|testicular|penile|biliary|mesothelioma|neuroblastoma)$/;
/** A phrase that begins or ends on one of these is a fragment of a longer name ("and adc payloads"), not a name. */
const CONNECTIVE = /^(?:the|a|an|of|and|or|in|for|with|to)$/;

/**
 * Trial names that are ordinary English words (or a person's name). Written in lower case in a question they are as
 * likely to be the word as the trial, so the matcher takes one only when it is spelled as the trial is, or when a drug
 * or cancer of the trial's own claims stands beside it.
 */
const COMMON_TRIAL_WORDS = new Set(["alex", "alina", "alliance", "altair", "ascent", "atomic", "card", "crown", "dynamic", "emerald", "galaxy", "idea", "impact", "mosaic", "pivot", "polo", "prima", "prospect", "protect", "quasar", "response", "scot", "sins", "solo", "stampede", "vega"]);

const CANCER_WORD = /cancer|carcinoma|tumou?r|neoplasm|malignan|leuk|lymphoma|melanoma|sarcoma|blastoma|myeloma|glioma/i;
const GENERIC_CANCER = new Set(["adenocarcinoma", "carcinoma", "tumor", "tumour", "neoplasm", "cancer", "adult", "malignancy", "sarcoma"]);

/** Lookup rows for one kind: ambiguous phrases (the same words naming two records) are dropped rather than guessed. */
function termRows(kind: ReasoningTerm[1], records: Array<{ id: string; phrases: string[]; trial?: boolean }>): ReasoningTerm[] {
  const owner = new Map<string, Set<string>>();
  const spelled = new Map<string, string>();
  for (const r of records) {
    for (const p of r.phrases) {
      const n = normalise(p);
      const toks = n.split(" ").filter(Boolean);
      if (!toks.length || toks.length > 6 || n.length < 3 || toks.every((t) => STOPPY.test(t)) || /^\d+$/.test(n) || CONNECTIVE.test(toks[0]) || CONNECTIVE.test(toks[toks.length - 1])) continue;
      if (kind === "trial" && NOT_A_TRIAL_TERM.test(n)) continue;
      (owner.get(n) ?? owner.set(n, new Set()).get(n)!).add(r.id);
      if (!spelled.has(`${n}|${r.id}`)) spelled.set(`${n}|${r.id}`, p);
      // A trial written as one word with its number ("SOLO1", "KEYNOTE189") is the name spaced out ("SOLO-1").
      if (r.trial && toks.length >= 2 && /^\d+$/.test(toks[toks.length - 1]) && toks.slice(0, -1).every((t) => /^[a-z]+$/.test(t))) {
        const joined = toks.join("");
        (owner.get(joined) ?? owner.set(joined, new Set()).get(joined)!).add(r.id);
      }
    }
  }
  const rows: ReasoningTerm[] = [];
  for (const [phrase, ids] of owner) {
    if (ids.size !== 1) {
      // Genuine shared all-caps trial acronyms (e.g., VISION in prostate and NSCLC) are emitted as weak=3
      // so the matcher accepts one only when a drug or cancer of that trial's own claims corroborates it.
      if (kind === "trial" && ids.size <= 3 && [...ids].every((id) => /^[A-Z][A-Z0-9-]{3,}$/.test(spelled.get(`${phrase}|${id}`) ?? ""))) {
        for (const id of [...ids].sort()) rows.push([phrase, kind, id, 3, spelled.get(`${phrase}|${id}`)!]);
      }
      continue;
    }
    const id = [...ids][0];
    const weak = kind === "trial" && /^[a-z]+$/.test(phrase);
    rows.push(weak ? [phrase, kind, id, COMMON_TRIAL_WORDS.has(phrase) ? 2 : 1, spelled.get(`${phrase}|${id}`)] : [phrase, kind, id]);
  }
  return rows;
}

/**
 * What a cancer is called in a question: a name or alias that says "cancer" (or is a tumour word), an acronym in capitals,
 * or a curated Ask alias. A bare "adult" or "adenocarcinoma" in a record's aliases does not name a cancer.
 */
function cancerPhrases(e: CorpusEntity | undefined, id: string): string[] {
  const curated = new Set((ASK_ALIASES[id] ?? []).map(normalise));
  return phrasesOf(e, id).filter((p) => {
    const n = normalise(p);
    if (curated.has(n)) return !GENERIC_CANCER.has(n);
    if (GENERIC_CANCER.has(n)) return false;
    const multi = n.includes(" ");
    return CANCER_WORD.test(p) || (!multi && /^[A-Z][A-Z0-9]{2,5}$/.test(p));
  });
}

function foreignRows(records: Array<{ id: string; phrases: string[] }>): ReasoningTerm[] {
  // One phrase may name two foreign cancers; it still names a foreign cancer, so collapse the owners.
  return termRows("cancer", records.flatMap((r) => r.phrases.map((p) => ({ id: OTHER_CANCER, phrases: [p] }))));
}

/** A readable name for display: a record's name without a trailing parenthetical, or the id spaced out. */
const displayName = (e: CorpusEntity | undefined, id: string) => (e ? e.name.replace(/\s*\([^)]*\)\s*$/, "").trim() : id.replace(/-/g, " "));

/** Walk `supersedes` back from a head result to count the earlier cuts it replaces. */
function earlierCuts(g: ArgumentGraph, head: string): number {
  let n = 0;
  let cur = (g.results.get(head)?.result as { supersedes?: string } | undefined)?.supersedes;
  const seen = new Set<string>([head]);
  while (cur && !seen.has(cur)) { n++; seen.add(cur); cur = (g.results.get(cur)?.result as { supersedes?: string } | undefined)?.supersedes; }
  return n;
}

const headOf = (g: ArgumentGraph, resultId: string): string => {
  let cur = resultId;
  const seen = new Set<string>();
  for (let next = g.supersededBy(cur); next && !seen.has(next); next = g.supersededBy(cur)) { seen.add(cur); cur = next; }
  return cur;
};

function headline(g: ArgumentGraph, resultId: string): string {
  const r = g.results.get(resultId)?.result as Record<string, unknown> | undefined;
  if (!r) return resultId;
  const parts = [String(r.endpoint ?? "Result")];
  if (r.kind === "relative-effect" && typeof r.estimate === "number") {
    const ci = r.confidenceInterval as { levelPercent?: number; lower?: number; upper?: number } | undefined;
    const when = effectTimeText(r);
    parts.push(`${String(r.measure ?? "estimate").replace(/-/g, " ")}${when ? ` ${when}` : ""} ${r.estimate}${ci && ci.lower !== undefined && ci.upper !== undefined ? ` (${ci.levelPercent ?? 95}% CI ${ci.lower} to ${ci.upper})` : ""}`);
  }
  const f = r.followUp as { statistic?: string; value?: number; unit?: string } | undefined;
  if (f && typeof f.value === "number") parts.push(`${f.statistic ?? "median"} follow-up ${f.value} ${f.unit ?? ""}`.trim());
  const cohort = typeof r.cohort === "string" ? g.cohorts.get(r.cohort)?.description : undefined;
  return `${parts.join(", ")}${cohort && cohort.length <= 90 ? ` — ${cohort}` : ""}`;
}

export function buildReasoningAskIndex(
  g: ArgumentGraph,
  models: readonly DecisionModel[],
  corpus: ReasoningCorpus,
  opts: { cancer?: string } = {},
): ReasoningAskIndex {
  const entity = (id: string) => corpus.get(id);
  const paperYear = new Map<string, number>();
  for (const p of corpus.kind("paper")) if (p.pmid && p.year) paperYear.set(String(p.pmid), p.year);

  const scopeCancer = opts.cancer;
  const scopedModels = scopeCancer ? models.filter((m) => m.situation.cancer === scopeCancer) : models;
  const claimsIn = [...g.claims.values()]
    .filter((c) => SHOWN_KINDS.has(c.kind) && (!scopeCancer || c.situation.cancer === scopeCancer))
    .sort((a, b) => a.id.localeCompare(b.id));

  /* ---------------------------------------------------------------- the drug vocabulary */
  const drugIds = new Set<string>();
  const drugClaims = scopeCancer ? claimsIn : [...g.claims.values()];
  for (const c of drugClaims) interventionDrugs([...c.intervention, ...c.comparator]).forEach((d) => drugIds.add(d));
  if (!scopeCancer) {
    for (const b of g.bindings.values()) {
      const { intervention, comparator } = armsOf(b);
      interventionDrugs([...intervention, ...comparator]).forEach((d) => drugIds.add(d));
    }
  }
  for (const m of scopedModels) for (const o of m.options) interventionDrugs(o.intervention).forEach((d) => drugIds.add(d));
  const drugTerms = termRows("drug", [...drugIds].sort().map((id) => ({ id, phrases: phrasesOf(entity(id), id) })));
  // A drug with no usable term (a record the corpus lacks) is still matched by its id spelled out.
  const scanDrugs = statementScanner(drugTerms);

  /* ---------------------------------------------------------------- claims */
  // The unanswered questions on the options that cite a claim, kept only when they are about a drug the claim gives
  // and the same cancer: an option's uncertainty about a different drug is not a question about this claim's evidence.
  const optionUncertainties = new Map<string, Set<string>>();
  const modelCited = new Set<string>();
  for (const m of scopedModels) for (const o of m.options) {
    for (const id of o.uncertainties) modelCited.add(id);
    for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) {
      modelCited.add(a.claim);
      const set = optionUncertainties.get(a.claim) ?? new Set<string>();
      o.uncertainties.forEach((u) => set.add(u));
      optionUncertainties.set(a.claim, set);
    }
  }
  const ongoingOf = (c: Claim) => c.searches.flatMap((s) => s.ongoingTrials ?? []);
  const trialsOfLines = (c: Claim): string[] => c.evidence.flatMap((l) => {
    const coh = l.result ? (g.results.get(l.result)?.result as { cohort?: string } | undefined)?.cohort : undefined;
    return coh ? g.cohortChain(coh).map((x) => g.cohorts.get(x)?.trial).filter((t): t is string => !!t) : [];
  });

  const trialOfResult = (rid: string): string | undefined => {
    const coh = (g.results.get(rid)?.result as { cohort?: string } | undefined)?.cohort;
    return coh ? g.cohortChain(coh).map((x) => g.cohorts.get(x)?.trial).find((t): t is string => !!t) : undefined;
  };
  const supersessionByHead = new Map<string, ReasoningSupersession>();
  const supersessionFor = (head: string): ReasoningSupersession | undefined => {
    const hit = supersessionByHead.get(head);
    if (hit) return hit;
    const earlier = earlierCuts(g, head);
    const cited = g.results.get(head);
    if (!earlier || !cited) return undefined;
    const coh = (cited.result as { cohort?: string }).cohort;
    const trial = coh ? g.cohortChain(coh).map((x) => g.cohorts.get(x)?.trial).find((t): t is string => !!t) : undefined;
    const s: ReasoningSupersession = { trialId: trial ?? coh ?? "", headResultId: head, headPmid: cited.pmid, ...(paperYear.has(cited.pmid) ? { headYear: paperYear.get(cited.pmid) } : {}), earlierCount: earlier, headline: headline(g, head) };
    supersessionByHead.set(head, s);
    return s;
  };

  // Topics: the table's, and every intervention that is not a drug and that the table does not cover, spelled out from its id.
  const nonDrug = (xs: readonly InterventionItem[]) => xs.filter((x) => interventionKind(x) !== "drug");
  const seedPrepared = preparedTerms(topicTermRows());
  const ownTopics = new Map<string, [string, string[]]>();
  for (const c of claimsIn) for (const x of nonDrug([...c.intervention, ...c.comparator])) {
    const id = typeof x === "string" ? x : x.id;
    if (NOT_A_TOPIC.test(id) || ownTopics.has(id) || scanTerms(tokensOf(spelled(id)), seedPrepared).length) continue;
    const phrase = normalise(spelled(id));
    if (phrase.split(" ").length >= 2) ownTopics.set(id, [id, [phrase]]);
  }
  const topicRows = topicTermRows([...ownTopics.values()]);
  const scanTopics = statementScanner(topicRows);
  const topicsOf = (c: Claim, tokens: string[]): string[] => unique([
    ...scanTopics(tokens).map((h) => h.id),
    ...nonDrug([...c.intervention, ...c.comparator]).flatMap((x) => scanTopics(tokensOf(spelled(typeof x === "string" ? x : x.id))).map((h) => h.id)),
  ]).sort();

  const claims: ReasoningClaim[] = claimsIn.map((c) => {
    const grade = g.gradeClaim(c.id);
    const standing = g.standing(c.id);
    const chain = [c.id, ...g.premisesOf(c.id)];
    const defeaters = chain.flatMap((id) => g.defeatersOn(id)).filter((d) => d.status === "open");
    const lines = c.evidence.filter((l) => l.result && g.results.has(l.result));
    const heads = unique(lines.map((l) => headOf(g, l.result!)));
    const tokens = tokensOf(c.statement);
    const statementDrugs = scanDrugs(tokens).map((h) => h.id);
    const core = unique(interventionDrugs([...c.intervention, ...c.comparator]));
    const drugs = unique([...core, ...statementDrugs]);
    const direct = trialsOfLines(c);
    const trials = unique(direct.length ? direct : g.premisesOf(c.id).flatMap((p) => trialsOfLines(g.claims.get(p)!)));
    const endpoints = unique([...(c.outcome ? [c.outcome.endpoint] : []), ...lines.map((l) => g.bindings.get(l.result!)?.endpoint).filter((e): e is NonNullable<typeof e> => !!e)]);
    const topics = topicsOf(c, tokens);
    const given = interventionDrugs(c.intervention);
    const openQuestions = [...(optionUncertainties.get(c.id) ?? [])].filter((id) => {
      const u = g.claims.get(id);
      return !!u && u.id !== c.id && u.kind === "absence" && u.situation.cancer === c.situation.cancer && interventionDrugs(u.intervention).some((d) => given.includes(d));
    }).sort();
    const uncertain = openQuestions.flatMap((id) => ongoingOf(g.claims.get(id)!));
    const replacing = heads.filter((h) => supersessionFor(h));
    const stale = lines.filter((l) => {
      const head = headOf(g, l.result!);
      if (head === l.result) return false;
      // A landmark rate can cite earlier hazard ratios for history (OlympiA). When it
      // also cites their replacement, the latest-cut summary already covers that chain.
      // Keep warnings for superseded rates, missing replacements and effect claims.
      return !(c.kind === "rate" && l.applicability.superseded && g.results.get(l.result!)?.result.kind === "relative-effect"
        && lines.some(other => other.result === head));
    }).map((l) => {
      const trial = trialOfResult(l.result!);
      const name = trial ? displayName(entity(trial), trial) : undefined;
      return `Cites ${cutPhrase(g, l.result!, name, paperYear)}, an earlier cut; the latest is ${cutPhrase(g, headOf(g, l.result!), undefined, paperYear)}.`;
    });
    // The strata of the situation, bar the fields the claim carries separately.
    const strata = Object.fromEntries(Object.entries(c.situation as Record<string, unknown>)
      .filter(([d, v]) => d !== "cancer" && d !== "phase" && d !== "receptorStatus" && Array.isArray(v) && v.length && v.every((x) => typeof x === "string"))
      .map(([d, v]) => [d, [...(v as string[])]]));
    return {
      id: c.id, cancer: c.situation.cancer, ...(c.situation.receptorStatus ? { receptor: [...c.situation.receptorStatus] } : {}), ...(c.situation.phase ? { phase: [...c.situation.phase] } : {}),
      ...(modelCited.has(c.id) ? { modelCited: true as const } : {}),
      drugs, ...(core.length < drugs.length ? { core } : {}), ...(topics.length ? { topics } : {}), ...(Object.keys(strata).length ? { strata } : {}), lines: c.evidence.length, trials, kind: c.kind as ReasoningKind, statement: c.statement, tier: grade.tier,
      downgrades: grade.ledger.filter((e) => e.steps > 0 || e.status === "open").map((e) => ({
        domain: e.domain, steps: e.steps,
        reason: cap(e.reason.replace(/^(undercutting|rebutting) defeater [a-z0-9-]+:\s*/i, "$1 defeater: "), 200),
        ...(e.status ? { status: e.status } : {}),
      })),
      openDefeaters: unique(defeaters.map((d) => d.id)).map((id) => ({ id, statement: cap(defeaters.find((d) => d.id === id)!.statement, 260) })),
      openDoubts: standing.own.open + standing.inherited.open,
      cohorts: standing.independentCohorts,
      heads: replacing, headPmids: unique(heads.map((h) => g.results.get(h)?.pmid).filter((p): p is string => !!p)),
      openQuestions,
      ongoingTrials: unique([...ongoingOf(c), ...uncertain]),
      ...(c.kind === "absence" ? { searches: c.searches.map((x) => ({ registry: x.registry, on: x.on, found: x.found })) } : {}),
      endpoints,
      ...(stale.length ? { supersededNote: unique(stale).join(" ") } : {}),
    };
  });

  /* ---------------------------------------------------------------- comparisons */
  const comparisons: ReasoningComparison[] = [];
  const shownIds = new Set(claims.map((c) => c.id));
  const memo = combinationMemo();
  for (const m of scopedModels) {
    const byId = new Map(m.options.map((o) => [o.id, o]));
    const { pairs } = g.compareOptions(m, m.situation);
    // The phases an option applies to: a model can span adjuvant and first-line options (RCC), and a pair of options from
    // two phases is a sequence, not a choice between them.
    const phasesOf = (o: DecisionModel["options"][number]): string[] => {
      const list = Array.isArray(o.appliesTo) ? o.appliesTo : [o.appliesTo];
      const own = list.flatMap((x) => x.phase ?? []);
      return unique(own.length ? own : (m.situation.phase ?? [])).sort();
    };
    const crossPhase = (x: DecisionModel["options"][number], y: DecisionModel["options"][number]) => {
      const [px, py] = [phasesOf(x), phasesOf(y)];
      return px.length > 0 && py.length > 0 && !px.some((v) => py.includes(v));
    };
    type Group = { a: string; b: string; drugsA: string[]; drugsB: string[]; relation: "head-to-head" | "incomparable"; claims: Set<string>; conflicts: boolean; cross: boolean };
    const groups = new Map<string, Group>();
    for (const p of pairs) {
      const oa = byId.get(p.a)!, ob = byId.get(p.b)!;
      const da = unique(interventionDrugs(oa.intervention)), db = unique(interventionDrugs(ob.intervention));
      if (!da.length || !db.length) continue;
      const [ka, kb] = [sortedKey(da), sortedKey(db)];
      if (ka === kb) continue;
      const flip = ka > kb;
      const [x, y, dx, dy] = flip ? [ob, oa, db, da] : [oa, ob, da, db];
      const cross = crossPhase(x, y);
      const key = `${sortedKey(dx)}|${sortedKey(dy)}${cross ? "|cross" : ""}`;
      const g0 = groups.get(key) ?? { a: x.id, b: y.id, drugsA: dx, drugsB: dy, relation: "incomparable" as const, claims: new Set<string>(), conflicts: false, cross };
      if (p.relation === "head-to-head" && g0.relation === "incomparable") { g0.relation = "head-to-head"; g0.a = x.id; g0.b = y.id; }
      p.claims.forEach((cid) => g0.claims.add(cid));
      g0.conflicts ||= x.conflictsWith.includes(y.id) || y.conflictsWith.includes(x.id);
      groups.set(key, g0);
    }
    for (const grp of [...groups.values()].sort((u, v) => `${sortedKey(u.drugsA)}|${sortedKey(u.drugsB)}|${u.cross}`.localeCompare(`${sortedKey(v.drugsA)}|${sortedKey(v.drugsB)}|${v.cross}`))) {
      const warnings = combinationWarningsFor(g, m, [grp.a, grp.b], memo);
      const untested = warnings.filter((w) => w.kind === "untested-combination");
      const safety = warnings.filter((w) => w.kind === "combination-safety-evidence");
      // Two options from different phases are a sequence, not a choice: the pair is kept only when the graph has something
      // to say about it (a trial that compared them, or a claim about giving one after the other or both together).
      if (grp.cross && grp.relation !== "head-to-head" && !untested.length && !safety.length) continue;
      const [oa, ob] = [byId.get(grp.a)!, byId.get(grp.b)!];
      // The setting of the pair: the model's own phase, or where the model spans phases, the options' phases.
      const phase = m.situation.phase ? [...m.situation.phase] : unique([...phasesOf(oa), ...phasesOf(ob)]).sort();
      comparisons.push({
        modelId: m.id, cancer: m.situation.cancer, ...(m.situation.receptorStatus ? { receptor: [...m.situation.receptorStatus] } : {}), ...(phase.length ? { phase } : {}),
        ...(grp.cross ? { crossPhase: true as const } : {}),
        drugsA: grp.drugsA, drugsB: grp.drugsB, labelA: byId.get(grp.a)!.label, labelB: byId.get(grp.b)!.label,
        relation: grp.relation, headToHeadClaims: [...grp.claims].filter((id) => shownIds.has(id)), conflicts: grp.conflicts,
        ...(untested.length ? { untestedWarning: { claims: unique(untested.flatMap((w) => w.claims)) } } : {}),
        ...(safety.length ? { safetyClaims: unique(safety.flatMap((w) => w.claims)) } : {}),
      });
    }
  }

  /* ---------------------------------------------------------------- terms */
  const claimCancers = unique([...claims.map((c) => c.cancer), ...comparisons.map((c) => c.cancer)]);
  const trialIds = unique(claims.flatMap((c) => c.trials)).sort();
  const trialTerms = termRows("trial", trialIds.map((id) => {
    const e = entity(id);
    const extra = [id.replace(/-/g, " "), e?.nct ?? "", /^nct\d{8}$/.test(id) ? id : ""].filter(Boolean);
    return { id, phrases: [...phrasesOf(e, id), ...extra], trial: true };
  }));

  const chainOf = (id: string): string[] => { const out = [id]; for (let p = g.cancerParents.get(id); p && !out.includes(p); p = g.cancerParents.get(p)) out.push(p); return out; };
  const cancerOwner = new Map<string, string>();
  const cancerRecords = new Map<string, { id: string; phrases: string[] }>();
  for (const R of claimCancers) cancerRecords.set(R, { id: R, phrases: cancerPhrases(entity(R), R) });
  for (const x of corpus.kind("cancer")) {
    const chain = chainOf(x.id);
    const descendantOf = claimCancers.filter((R) => chain.includes(R));
    const ancestorOf = claimCancers.filter((R) => chainOf(R).includes(x.id));
    const target = descendantOf.length ? descendantOf[0] : ancestorOf.length === 1 ? ancestorOf[0] : undefined;
    if (!target || cancerOwner.has(x.id)) continue;
    cancerOwner.set(x.id, target);
    cancerRecords.get(target)!.phrases.push(...cancerPhrases(x, x.id));
  }
  // Cancers the graph does not model are still named, so that a question about melanoma is not read as one about lung cancer.
  const foreign = corpus.kind("cancer").filter((x) => !cancerOwner.has(x.id) && !claimCancers.includes(x.id)).map((x) => ({ id: OTHER_CANCER, phrases: cancerPhrases(x, x.id) }));
  const mappedCancerTerms = termRows("cancer", [...cancerRecords.values()]);
  // A subtype and its parent can both have claims. Keep receptor-specific
  // breast questions on the breast model, which also filters by receptor.
  // Recover the EGFR-qualified lung alias without assigning ambiguous
  // organ names (e.g. biliary cancer) to a single subtype.
  const qualified = termRows("cancer", [
    { id: "breast-cancer", phrases: ASK_ALIASES.tnbc },
    { id: "nsclc", phrases: ["EGFR lung cancer", "EGFR-mutant lung cancer"] },
  ].filter(record => cancerRecords.has(record.id)));
  const known = new Set(mappedCancerTerms.map(t => t[0]));
  mappedCancerTerms.push(...qualified.filter(t => !known.has(t[0])));
  const mappedPhrases = new Set(mappedCancerTerms.map((t) => t[0]));
  const cancerTerms = mappedCancerTerms.concat(foreignRows(foreign).filter((t) => !mappedPhrases.has(t[0])));

  const technologyMembers = new Map<string, string[]>();
  for (const id of [...drugIds].sort()) for (const t of entity(id)?.technologies ?? []) technologyMembers.set(t, [...(technologyMembers.get(t) ?? []), id]);
  const classes: Record<string, string[]> = {};
  for (const [t, members] of technologyMembers) if (members.length >= 2 && entity(t)) classes[t] = members;
  const classTerms = termRows("class", Object.keys(classes).sort().map((id) => ({ id, phrases: phrasesOf(entity(id), id) })));

  // A phrase that names a drug, a cancer or a class is never also a trial: "bevacizumab" and "NSCLC" turn up among trial aliases.
  const taken = new Set([...drugTerms, ...cancerTerms, ...classTerms].map((t) => t[0]));
  // A topic is kept only when a claim carries it: a question about a topic the graph says nothing about gets no card.
  const carried = new Map<string, Set<string>>();
  for (const c of claims) for (const id of c.topics ?? []) {
    const cancers = carried.get(id) ?? new Set<string>();
    cancers.add(c.cancer);
    carried.set(id, cancers);
  }
  const topicTerms = topicRows.filter((t) => carried.has(t[2]));
  const topicCancers: Record<string, string[]> = {};
  for (const id of [...carried.keys()].sort()) {
    const cancers = [...carried.get(id)!].sort();
    // Evidence in a subtype (e.g. DCIS) does not make its parent's procedure ambiguous.
    // Infer the parent only if it has evidence of its own and covers every cancer here.
    const parent = cancers.find(c => cancers.every(other => chainOf(other).includes(c)));
    topicCancers[id] = parent ? [parent] : cancers;
  }
  const terms = [...drugTerms, ...cancerTerms, ...classTerms, ...topicTerms, ...trialTerms.filter((t) => !taken.has(t[0]))].sort((u, v) => u[0].localeCompare(v[0]) || u[1].localeCompare(v[1]));

  /* ---------------------------------------------------------------- names, supersessions */
  const names: Record<string, string> = {};
  const nameIds = unique([
    ...claims.flatMap((c) => [...c.drugs, ...c.trials, c.cancer]),
    ...comparisons.flatMap((c) => [...c.drugsA, ...c.drugsB, c.cancer]),
  ]).sort();
  for (const id of nameIds) names[id] = displayName(entity(id), id);
  for (const m of scopedModels) names[m.id] = m.title;

  const cited = new Set(claims.flatMap((c) => c.heads));
  const supersessions = [...supersessionByHead.values()].filter((s) => cited.has(s.headResultId)).sort((u, v) => u.headResultId.localeCompare(v.headResultId));

  /* ---------------------------------------------------------------- trial outcomes at their latest cut */
  // Every trial a claim cites whose headline result a later data cut replaced: the head cuts, what they replaced, and the
  // figures the trial record's own summary still prints from a replaced cut.
  const outcomes: Record<string, ReasoningTrialOutcome> = {};
  for (const trial of trialIds) {
    const h = headlineFor(trial, { g, corpus: corpus as unknown as OutcomeCorpus });
    if (!h.cuts.some((c) => c.replaces)) continue;
    outcomes[trial] = {
      cuts: h.cuts.map((c) => ({
        endpoint: c.endpoint, figure: c.figure, pmid: c.pmid, ...(c.year ? { year: c.year } : {}), ...(c.doi ? { doi: c.doi } : {}),
        ...(c.replaces ? { replaces: c.replaces.map((r) => r.label) } : {}),
      })),
      ...(h.staleFigures.length ? { stale: h.staleFigures.map((x) => ({ figure: x.figure, ...(x.year ? { year: x.year } : {}), head: h.cuts.findIndex((c) => c.resultId === x.head) })) } : {}),
    };
    names[trial] ??= displayName(entity(trial), trial);
  }

  return { version: 1, terms, names, classes, topicCancers, claims, comparisons, supersessions, outcomes };
}

/**
 * The index cut by cancer: a manifest of the lookup terms and the map to the shards, and one shard per cancer with its
 * claims, the comparisons of its decision models and what they cite. `mergeReasoningShards` puts them back together, and
 * the result is the index this was cut from; the file names are the cancer ids.
 */
export function splitReasoningIndex(index: ReasoningAskIndex): { manifest: ReasoningAskManifest; shards: Record<string, ReasoningAskShard> } {
  const cancers = unique([...index.claims.map((c) => c.cancer), ...index.comparisons.map((c) => c.cancer)]).sort();
  const shards: Record<string, ReasoningAskShard> = {};
  const used = new Set<string>();
  const heads = new Map(index.supersessions.map((s) => [s.headResultId, s]));
  for (const cancer of cancers) {
    const claims = index.claims.filter((c) => c.cancer === cancer);
    const comparisons = index.comparisons.filter((c) => c.cancer === cancer);
    const trials = unique(claims.flatMap((c) => c.trials));
    const ids = unique([
      ...claims.flatMap((c) => [c.cancer, ...c.drugs, ...c.trials]),
      ...comparisons.flatMap((c) => [c.modelId, c.cancer, ...c.drugsA, ...c.drugsB]),
      ...trials,
    ]);
    const names: Record<string, string> = {};
    for (const id of ids) if (index.names[id] !== undefined) { names[id] = index.names[id]; used.add(id); }
    shards[cancer] = {
      version: 1, cancer, claims, comparisons,
      supersessions: unique(claims.flatMap((c) => c.heads)).map((h) => heads.get(h)).filter((s): s is ReasoningSupersession => !!s).sort((u, v) => u.headResultId.localeCompare(v.headResultId)),
      outcomes: Object.fromEntries(trials.filter((t) => index.outcomes?.[t]).sort().map((t) => [t, index.outcomes![t]])),
      names,
    };
  }
  // Names no shard carries (and names of ids a supersession or an outcome added) stay with the manifest.
  const leftover: Record<string, string> = {};
  for (const [id, n] of Object.entries(index.names)) if (!used.has(id)) leftover[id] = n;
  const fileOf = (cancer: string) => `${cancer.replace(/[^a-z0-9-]/gi, "-")}.json`;
  const manifest: ReasoningAskManifest = {
    version: 1, ...(index.built ? { built: index.built } : {}), terms: index.terms, classes: index.classes,
    ...(index.topicCancers ? { topicCancers: index.topicCancers } : {}), names: leftover,
    modelOrder: unique(index.comparisons.map((c) => c.modelId)),
    shards: Object.fromEntries(cancers.map((cancer) => [cancer, {
      file: fileOf(cancer), claims: shards[cancer].claims.length, comparisons: shards[cancer].comparisons.length,
      drugs: unique([...shards[cancer].claims.flatMap((c) => c.drugs), ...shards[cancer].comparisons.flatMap((c) => [...c.drugsA, ...c.drugsB])]).sort(),
      trials: unique(shards[cancer].claims.flatMap((c) => c.trials)).sort(),
      topics: unique(shards[cancer].claims.flatMap((c) => c.topics ?? [])).sort(),
    }])),
  };
  return { manifest, shards };
}
