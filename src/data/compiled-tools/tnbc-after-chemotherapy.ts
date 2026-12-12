import { tnbcAfterChemotherapyTool as reference } from "@/data/decision-tools/tnbc-after-chemotherapy";
import { tnbcResidual } from "@/data/reasoning/tnbc-residual";
import type { Answers } from "@/lib/decision-tool-core";
import type { CardSpec, CompileConfig, CompiledQuestion, QuoteRef } from "@/lib/reasoning/decision-compiler";
import type { Dimension } from "@/lib/reasoning/situation";

/**
 * THE AID FOR TRIPLE-NEGATIVE DISEASE AFTER CHEMOTHERAPY, COMPILED FROM THE ARGUMENT GRAPH: built in shadow, not
 * registered, and not yet ready to serve.
 *
 * Compiled from `tnbc-residual-adjuvant-decision` (src/data/reasoning/tnbc-residual/decision.ts) to stand in for the
 * hand-written aid in src/data/decision-tools/tnbc-after-chemotherapy.ts, which stays live and is the reference this
 * is tested against (src/lib/reasoning/decision-compiler-batch3.test.ts). It shows the same 11 cards in the same order
 * on all 24 combinations of answers, each applying, with the reference's words, claims, certainty and papers.
 *
 * What it cannot yet show is every quote. The reference quotes NICE TA851, TA886 and NG101 eight times, and the graph
 * holds none of those sentences: a NICE line on a claim must be listed in its regulatory record
 * (src/data/reasoning/regulatory.ts), which this change does not edit. It quotes OnCo's own NCCN-derived
 * standard-of-care row twice, which the graph deliberately holds as no claim's evidence. And the Breast Cancer Now page
 * it quotes on genetic testing no longer says what the reference quotes. Those slots are pinned in the test by card and
 * position; until the NICE lines land, the aid must stay in shadow.
 *
 * What the graph decides here: every card but the last is a companion, shown on the answers the classic aid shows it
 * on. The closing follow-up card stands for the model's options together, so it shows wherever any of them is open.
 * The model holds no option for a complete response without neoadjuvant pembrolizumab, so on those answers the
 * immunotherapy course is left open (`io`), and the follow-up card names that as something it applies through.
 */

/** A line of a claim: `line` indexes its evidence, and `more` adds an excerpt or a join. */
const at = (claim: string, line = 0, more: Omit<QuoteRef, "claim" | "line"> = {}): QuoteRef => ({ claim, line, ...more });

/** The classic card's words and safety annotations, with the claims it rests on (none where no consumer names it). */
const card = (id: string, quotes: QuoteRef[]): Pick<CardSpec, "id" | "title" | "meaning" | "questions" | "links" | "safety" | "claims" | "quotes"> => {
  const c = reference.cards.find((x) => x.id === id);
  if (!c) throw new Error(`tnbc-after-chemotherapy: no reference card ${id}`);
  const consumer = tnbcResidual.consumers.find((u) => u.card === id);
  return {
    id, title: c.title, meaning: c.meaning, ...(c.questions ? { questions: c.questions } : {}), ...(c.links ? { links: c.links } : {}),
    safety: { tone: c.tone, action: c.action, ...(c.intensity ? { intensity: c.intensity } : {}), ...(c.subject ? { subject: c.subject } : {}), ...(c.qualifies ? { qualifies: c.qualifies } : {}), ...(c.supportingClaim ? { supportingClaim: c.supportingClaim } : {}) },
    claims: consumer ? consumer.claims : [],
    quotes,
  };
};

const question = (id: string, set?: (value: string) => Partial<Record<Dimension, string[]>>): CompiledQuestion => {
  const i = reference.inputs.find((x) => x.id === id);
  if (!i) throw new Error(`tnbc-after-chemotherapy: no reference question ${id}`);
  return {
    id: i.id, label: i.label, hint: i.hint, icon: i.icon, ...(i.unknownValue ? { unknownValue: i.unknownValue } : {}),
    options: i.options.map((o) => ({ value: o.value, label: o.label, hint: o.hint, ...(o.riskFeature ? { riskFeature: true as const } : {}), ...(set ? { set: set(o.value) } : {}) })),
  };
};

/** The source a graph URL is cited as: each paper by its DOI, as the classic aid cites it. */
const doi = (d: string) => {
  const s = reference.sources.find((x) => x.url === `https://doi.org/${d}`);
  if (!s) throw new Error(`tnbc-after-chemotherapy: the reference cites no ${d}`);
  return s;
};

const RESPONSE: Record<string, string[]> = { pcr: ["pcr"], rcb1: ["rcb-i"], rcb23: ["rcb-ii", "rcb-iii"], unknown: ["residual-class-not-stated"] };
const BRCA: Record<string, string[]> = { variant: ["pathogenic-variant"], none: ["no-variant"] };
const RESIDUAL = ["rcb1", "rcb23", "unknown"];

/** Symmans's abstract on 10-year relapse-free survival by RCB class, triple-negative figures only. */
const SYMMANS_TNBC = at("her2-rcb-separates-outcome-on-trastuzumab", 0, {
  excerpt: "Estimates of 10-year relapse-free survival rates in the four RCB classes (pathologic complete response, RCB-I, RCB-II, and RCB-III) were 86%, 81%, 55%, and 23% for triple receptor-negative",
});
const OLAPARIB_IDFS = "olaparib-idfs-gbrca-residual-without-io";
const PEMBRO_OS = "pembrolizumab-os-5y-whole-trial";
const GERMLINE = "tnbc-germline-testing-and-relatives";

// Reading order is the classic aid's: the response, the drug the BRCA result points to, what the result means, then
// pembrolizumab and follow-up.
export const TNBC_AFTER_CHEMOTHERAPY_CARDS: CardSpec[] = [
  { ...card("pcr", [SYMMANS_TNBC, at("pembrolizumab-efs-after-pcr", 2)]), companion: { response: ["pcr"] } },
  {
    ...card("rcb-not-reported", [at("rcb-separates-outcome-without-io", 3, {
      excerpt: "the association we observed between RCB and a patient's residual risk suggests that prospective evaluation of RCB could be considered to become part of standard pathology reporting after neoadjuvant therapy.",
    })]),
    companion: { response: ["unknown"] },
  },
  // Not yet quoted: TA886 1.1 (first) and the OnCo standard-of-care row (fourth).
  {
    ...card("olaparib", [at(OLAPARIB_IDFS, 3), at("olaparib-os-gbrca-residual-without-io", 3, { excerpt: "Four-year OS was 89.8% in the olaparib group and 86.4% in the placebo group" })]),
    companion: { response: RESIDUAL, brca: ["variant"] },
  },
  // Not yet quoted: the OnCo standard-of-care row (third).
  { ...card("capecitabine", [at("capecitabine-dfs-residual-tnbc-without-io"), at("capecitabine-hand-foot-syndrome-create-x")]), companion: { response: RESIDUAL, brca: ["none"] } },
  // Not yet quoted: NG101 1.3.6 (first) and TA886 1.1 (third). Breast Cancer Now's page as it reads now (second).
  { ...card("get-tested", [at(GERMLINE, 2, { join: [at(GERMLINE, 3)], joinWith: " … " })]), companion: { brca: ["not-tested"] } },
  { ...card("rcb-class", [SYMMANS_TNBC, at("rcb-separates-outcome-without-io", 2)]), companion: { response: ["rcb1", "rcb23"] } },
  // Not yet quoted: TA886 1.1 (second).
  { ...card("pcr-brca", [at(OLAPARIB_IDFS, 4)]), companion: { response: ["pcr"], brca: ["variant"] } },
  { ...card("brca-family", [at(GERMLINE), at(GERMLINE, 1)]), companion: { brca: ["variant"] } },
  // Not yet quoted: TA851 1.1 (first).
  {
    ...card("pembro-continues", [at(PEMBRO_OS, 1), at(PEMBRO_OS, 0, { excerpt: "The estimated overall survival at 60 months was 86.6% (95% confidence interval [CI], 84.0 to 88.8) in the pembrolizumab-chemotherapy group, as compared with 81.7% (95% CI, 77.5 to 85.2) in the placebo-chemotherapy group" })]),
    companion: { pembro: ["yes"] },
  },
  // Stands in for TA851 1.1 until it is quoted: KEYNOTE-522 gave pembrolizumab from before surgery.
  { ...card("no-pembro", [at(PEMBRO_OS, 2)]), companion: { pembro: ["no"] } },
  // Not yet quoted: NG101 1.15.1 and 1.15.4. The card stands for the model's options together.
  {
    ...card("follow-up", []),
    options: tnbcResidual.decisions.find((d) => d.id === "tnbc-residual-adjuvant-decision")!.options.map((o) => o.id),
    appliesWhileOpen: {
      derived: ["io"],
      reason: "Follow-up and a written care plan apply after any neoadjuvant course; the model's options after a complete response are written for a course that included pembrolizumab.",
    },
  },
];

export const tnbcAfterChemotherapyCompiledConfig: CompileConfig = {
  toolId: reference.id,
  // Built in shadow: nothing serves it. It is not ready to serve until the NICE lines are on the graph (see above).
  status: "shadow",
  cancerId: reference.cancerId,
  entityIds: reference.entityIds,
  title: reference.title,
  short: reference.short,
  lede: reference.lede,
  icon: reference.icon,
  guideline: reference.guideline,
  // The graph quotes the papers by PubMed id; the classic aid cites each by its DOI. The Breast Cancer Now page it
  // cites under its own label at the same URL.
  citeAs: {
    ...Object.fromEntries(reference.sources.map((s) => [s.url, s])),
    "https://pubmed.ncbi.nlm.nih.gov/28135148/": doi("10.1200/JCO.2015.63.1010"),
    "https://pubmed.ncbi.nlm.nih.gov/34902335/": doi("10.1016/S1470-2045(21)00589-1"),
    "https://pubmed.ncbi.nlm.nih.gov/28564564/": doi("10.1056/NEJMoa1612645"),
    "https://pubmed.ncbi.nlm.nih.gov/34081848/": doi("10.1056/NEJMoa2105215"),
    "https://pubmed.ncbi.nlm.nih.gov/36228963/": doi("10.1016/j.annonc.2022.09.159"),
    "https://pubmed.ncbi.nlm.nih.gov/32101663/": doi("10.1056/NEJMoa1910549"),
    "https://pubmed.ncbi.nlm.nih.gov/39282906/": doi("10.1056/NEJMoa2409932"),
  },
  sources: reference.sources,
  questions: [
    question("response", (v) => ({ pathologicResponse: RESPONSE[v] })),
    question("brca", (v) => (BRCA[v] ? { germlineBrca: BRCA[v] } : {})),
    question("pembro"),
  ],
  derived: [
    {
      id: "io", label: "Whether the neoadjuvant course included immunotherapy", from: ["pembro", "response"],
      answers: [
        { value: "given", set: { neoadjuvantImmunotherapy: ["given"] } },
        { value: "not-given", set: { neoadjuvantImmunotherapy: ["not-given"] } },
        // No option of the model is written for a complete response without immunotherapy: left open.
        { value: "pcr-without-io", set: {} },
      ],
      derive: (a: Answers) => (a.pembro === "yes" ? "given" : a.response === "pcr" ? "pcr-without-io" : "not-given"),
    },
  ],
  unasked: [
    { dimension: "intrinsicSubtype", label: "The intrinsic subtype", reason: "Not on a routine pathology report; capecitabine is discussed for residual disease whatever the subtype." },
    { dimension: "residualNodes", label: "Whether nodes still held cancer at surgery", reason: "The aid reads the RCB class, which takes the nodes into account." },
    { dimension: "ctdna", label: "A circulating tumour DNA result", reason: "Not a routine test after surgery, and c-TRAK TN did not establish a benefit from acting on it." },
  ],
  cards: TNBC_AFTER_CHEMOTHERAPY_CARDS,
  listOrder: reference.cards.map((c) => c.id),
  toolQuestions: reference.questions,
  notes: reference.notes,
  links: reference.links,
  asOf: reference.asOf,
};
