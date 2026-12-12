import { breastSurgeryChoiceTool as reference } from "@/data/decision-tools/breast-surgery-choice";
import { breastSurgery } from "@/data/reasoning/breast-surgery";
import type { Answers } from "@/lib/decision-tool-core";
import type { CardSpec, CompileConfig, CompiledQuestion, QuoteRef } from "@/lib/reasoning/decision-compiler";
import type { Dimension } from "@/lib/reasoning/situation";

/**
 * THE BREAST SURGERY CHOICE AID, COMPILED FROM THE ARGUMENT GRAPH: served in the hand-written aid's place.
 *
 * Compiled from `breast-surgery-decision` (src/data/reasoning/breast-surgery/decision.ts) and registered in
 * COMPILED_TOOL_CONFIGS (src/data/compiled-tools/index.ts) in place of the hand-written aid in
 * src/data/decision-tools/breast-surgery-choice.ts, which stays as the reference this is proved equal to
 * (src/lib/reasoning/decision-compiler-batch3.test.ts): the same 18 cards in the same order on all 108 combinations of
 * answers, each showing as applying; the same questions; and on every card the same words, grade, papers, claims and
 * sources.
 *
 * What the graph decides here: the model holds the choice between conservation and mastectomy, and the aid is read
 * while that operation is being planned, so mastectomy always applies and the closing card that stands for both
 * operations is an option card. Every other card is a companion: the classic aid shows each statement on the answers
 * the sentence it quotes is written for, and so does this one.
 *
 * Every quote is a line of NG101, Macmillan, Cancer Research UK or a trial abstract as the graph holds it, a run of its
 * words (`excerpt`), or lines of one page joined into the passage the classic aid quotes (`join`). Macmillan's bulleted
 * list of reasons for a mastectomy is printed as the classic aid prints it, its items joined by commas
 * (`joinWith: ", "`). Two passages differ from the classic aid in punctuation only, pinned in the test as FOLDED: the
 * classic aid turns Macmillan's en dash before "this is called multicentric breast cancer" into a comma; and it ends
 * the EBCTCG sentence at "year 10" with a full stop of its own, where the graph quotes the run of words.
 *
 * The words a reader sees (titles, meanings, questions, links, notes) are the classic aid's, read from it, and the
 * claims each card rests on are the classic card's, read from the slice's consumers; neither is retyped here.
 */

const S = "bsurg-";

/** A line of a claim of the slice: `line` indexes its evidence, and `more` adds an excerpt or a join. */
const at = (claim: string, line = 0, more: Omit<QuoteRef, "claim" | "line"> = {}): QuoteRef => ({ claim: S + claim, line, ...more });

/** The classic card's words, safety annotations and claims, with the quotes given here, one for each of its quotes. */
const card = (id: string, quotes: QuoteRef[]): Pick<CardSpec, "id" | "title" | "meaning" | "questions" | "links" | "safety" | "claims" | "quotes"> => {
  const c = reference.cards.find((x) => x.id === id);
  const consumer = breastSurgery.consumers.find((u) => u.card === id);
  if (!c || !consumer) throw new Error(`breast-surgery-choice: no reference card or consumer ${id}`);
  if (quotes.length !== c.quotes.length) throw new Error(`breast-surgery-choice: card ${id} quotes ${quotes.length} passages where the reference quotes ${c.quotes.length}`);
  return {
    id, title: c.title, meaning: c.meaning, ...(c.questions ? { questions: c.questions } : {}), ...(c.links ? { links: c.links } : {}),
    safety: { tone: c.tone, action: c.action, ...(c.intensity ? { intensity: c.intensity } : {}), ...(c.subject ? { subject: c.subject } : {}), ...(c.qualifies ? { qualifies: c.qualifies } : {}), ...(c.supportingClaim ? { supportingClaim: c.supportingClaim } : {}) },
    claims: consumer.claims,
    quotes,
  };
};

const question = (id: string, set?: (value: string) => Partial<Record<Dimension, string[]>>): CompiledQuestion => {
  const i = reference.inputs.find((x) => x.id === id);
  if (!i) throw new Error(`breast-surgery-choice: no reference question ${id}`);
  return {
    id: i.id, label: i.label, hint: i.hint, icon: i.icon, ...(i.unknownValue ? { unknownValue: i.unknownValue } : {}),
    options: i.options.map((o) => ({ value: o.value, label: o.label, hint: o.hint, ...(o.riskFeature ? { riskFeature: true as const } : {}), ...(set ? { set: set(o.value) } : {}) })),
  };
};

/** The source a graph URL is cited as: each trial abstract by the paper's DOI, as the classic aid cites it. */
const doi = (d: string) => {
  const s = reference.sources.find((x) => x.url === `https://doi.org/${d}`);
  if (!s) throw new Error(`breast-surgery-choice: the reference cites no ${d}`);
  return s;
};

/**
 * The operation the answers point to, as the classic aid reads them. Conservation needs one area of disease and either
 * radiotherapy or NICE's very low risk group (1.13.7), which a positive node biopsy rules out; "-omit" marks that group.
 */
const plan = (a: Answers): string => {
  if (a.extent === "multiple") return "multiple";
  const omit = a.lowrisk === "yes" && a.nodes !== "biopsy-positive";
  if (a.radiotherapy === "cannot") return omit ? "prior-rt-omit" : "prior-rt";
  if (a.extent === "large-relative") return omit ? "large-omit" : "large";
  return omit ? "small-omit" : "small";
};
const ONE_AREA = ["small-relative", "large-relative"];
const OMIT = ["small-omit", "large-omit", "prior-rt-omit"];
const CONSERVING = ["small", "small-omit", "large", "large-omit", "prior-rt-omit"];
const NOT_CONSERVING = ["prior-rt", "multiple"];

// Reading order is the classic aid's: the operation, survival, radiotherapy and margins, the armpit, reconstruction,
// lymphoedema, then the closing card. In the very low risk group the omission card reads with the operation, before
// margins (`lead`); after a positive node biopsy it reads after the clearance card that rules the group out.
export const BREAST_SURGERY_CHOICE_CARDS: CardSpec[] = [
  { ...card("previous-radiotherapy", [at("prior-rt", 1, { join: [at("prior-rt")] }), at("whole")]), companion: { extent: ONE_AREA, radiotherapy: ["cannot"] }, lead: { plan: OMIT } },
  {
    ...card("bcs-first", [
      at("conserve", 0, { excerpt: "Breast surgeons will try to do an operation that means you can keep your breast (breast-conserving surgery). But sometimes they may recommend a mastectomy." }),
      at("whole"),
    ]),
    companion: { plan: ["small", "small-omit"] }, lead: { plan: OMIT },
  },
  { ...card("bcs-or-mastectomy-by-size", [at("conserve"), at("shape", 3)]), companion: { plan: ["large", "large-omit", "prior-rt-omit"] }, lead: { plan: OMIT } },
  // Macmillan's list of reasons, bullet by bullet, as one passage: the items separated by commas, as a sentence.
  {
    ...card("mastectomy-indicated", [at("conserve", 0, { join: [at("extent"), at("extent", 1), at("extent", 3), at("prior-rt"), at("extent", 4)], joinWith: ", " })]),
    companion: { plan: NOT_CONSERVING },
  },
  { ...card("survival-same", [at("cause"), at("b06", 2)]), companion: {}, lead: { plan: OMIT } },
  {
    ...card("radiotherapy-after-bcs", [
      at("schedule"), at("schedule", 1),
      at("rt-death", 1, { excerpt: "Overall, about one breast cancer death was avoided by year 15 for every four recurrences avoided by year 10" }),
    ]),
    companion: { plan: ["small", "large"] },
  },
  { ...card("margins-and-second-operation", [at("margin"), at("margin", 2)]), companion: { plan: CONSERVING } },
  { ...card("radiotherapy-after-mastectomy", [at("pmrt"), at("pmrt", 1), at("pmrt-low")]), companion: { plan: NOT_CONSERVING } },
  { ...card("axilla-clearance", [at("clear"), at("arm")]), companion: { nodes: ["biopsy-positive"] } },
  { ...card("radiotherapy-omission", [at("omit"), at("omit-rates"), at("omit-rates", 1)]), companion: { extent: ONE_AREA, lowrisk: ["yes"] }, lead: { plan: OMIT } },
  { ...card("axilla-sentinel", [at("stage"), at("further")]), companion: { nodes: ["normal"] } },
  { ...card("axilla-unknown", [at("scan")]), companion: { nodes: ["unknown"] } },
  { ...card("reconstruction-after-conserving", [at("shape", 2), at("shape", 4)]), companion: { plan: CONSERVING } },
  { ...card("reconstruction-offer", [at("reconstruct"), at("timing"), at("timing", 1)]), companion: { plan: NOT_CONSERVING, reconstruction: ["yes"] } },
  { ...card("reconstruction-declined", [at("reconstruct", 1), at("reconstruct", 2)]), companion: { plan: NOT_CONSERVING, reconstruction: ["no"] } },
  { ...card("reconstruction-undecided", [at("trade"), at("trade", 1), at("trade", 3)]), companion: { plan: NOT_CONSERVING, reconstruction: ["undecided"] } },
  { ...card("lymphoedema-whatever-you-choose", [at("arm-info"), at("arm-incidence", 2)]), companion: {} },
  // The closing card stands for the decision itself: either operation, of which mastectomy is always open.
  { ...card("ask-your-team", [at("share")]), options: ["conserve-rt", "mastectomy"] },
];

export const breastSurgeryChoiceCompiledConfig: CompileConfig = {
  toolId: reference.id,
  status: "served",
  cancerId: reference.cancerId,
  entityIds: reference.entityIds,
  title: reference.title,
  short: reference.short,
  lede: reference.lede,
  icon: reference.icon,
  guideline: reference.guideline,
  // The graph quotes the trials by PubMed id; the classic aid cites each paper by its DOI. The pages it quotes
  // (NG101's Recommendations chapter, Macmillan, Cancer Research UK) it cites under its own labels at the same URLs.
  citeAs: {
    ...Object.fromEntries(reference.sources.map((s) => [s.url, s])),
    "https://pubmed.ncbi.nlm.nih.gov/12393819/": doi("10.1056/NEJMoa020989"),
    "https://pubmed.ncbi.nlm.nih.gov/12393820/": doi("10.1056/NEJMoa022152"),
    "https://pubmed.ncbi.nlm.nih.gov/22019144/": doi("10.1016/S0140-6736(11)61629-2"),
    "https://pubmed.ncbi.nlm.nih.gov/23540561/": doi("10.1016/S1470-2045(13)70076-7"),
    "https://pubmed.ncbi.nlm.nih.gov/36383926/": doi("10.1200/JCO.22.01565"),
  },
  sources: reference.sources,
  questions: [
    question("extent"),
    question("radiotherapy"),
    question("nodes", (v) => (v === "normal" ? { axillaryFinding: ["clinically-negative"] } : v === "biopsy-positive" ? { axillaryFinding: ["needle-positive"] } : {})),
    question("reconstruction"),
    question("lowrisk"),
  ],
  derived: [
    {
      id: "plan", label: "Whether conservation with radiotherapy is open", from: ["extent", "radiotherapy", "nodes", "lowrisk"],
      // One large area leaves conservation to the surgeon's judgement of the size against the breast: open.
      answers: [
        { value: "small", set: { conservationWithRt: ["feasible"] } },
        { value: "small-omit", set: { conservationWithRt: ["feasible"] } },
        { value: "large", set: {} },
        { value: "large-omit", set: {} },
        { value: "prior-rt-omit", set: { conservationWithRt: ["unsuitable"] } },
        { value: "prior-rt", set: { conservationWithRt: ["unsuitable"] } },
        { value: "multiple", set: { conservationWithRt: ["unsuitable"] } },
      ],
      derive: plan,
    },
  ],
  unstated: [
    { dimension: "breastProcedure", values: ["planning"], reason: "The aid is read while the operation is being chosen, before either is done." },
  ],
  unasked: [
    { dimension: "germlineBrca", label: "An inherited BRCA variant", reason: "Conservation is open with or without a BRCA variant; the classic aid names a gene result only among Macmillan's reasons for mastectomy." },
    { dimension: "phase", label: "Whether surgery has already been done", reason: "The aid is read before the operation; radiotherapy after it depends on the pathology the operation returns." },
    { dimension: "wholeBreastRtWithSystemic", label: "Whether whole-breast radiotherapy with systemic treatment is planned", reason: "That is decided after conservation, from the pathology, and only bears on the sentinel-node discussion." },
    { dimension: "breastRtOmission", label: "Whether NICE's very low risk group applies after surgery", reason: "The aid asks whether the reader expects to be in the group; NG101 confirms it from the final pathology." },
    { dimension: "axillaryNodes", label: "The final number of involved nodes", reason: "Known only after surgery; the aid asks what the ultrasound and needle biopsy showed." },
    { dimension: "receptorStatus", label: "The receptor result", reason: "The receptor result decides the drugs, which are on the subtype pages, not the operation." },
    { dimension: "histologicGrade", label: "The tumour grade", reason: "Folded into the very low risk question, as NG101 defines that group." },
    { dimension: "postMastectomyRisk", label: "The pathology after mastectomy", reason: "Known only after the operation; the card quotes all three NG101 rules for radiotherapy after mastectomy." },
  ],
  cards: BREAST_SURGERY_CHOICE_CARDS,
  listOrder: reference.cards.map((c) => c.id),
  uncarded: [
    { option: "reconstruction", branches: [0], reason: "The reconstruction cards quote NG101 for the reader's stated preference, where mastectomy is on the table." },
    { option: "sentinel", branches: [0], reason: "The sentinel card is shown on a normal axillary ultrasound or negative needle biopsy, as NG101 1.4.9 is written." },
    { option: "clearance", branches: [0, 1], reason: "The clearance card is shown on a positive needle biopsy; after a sentinel biopsy the sentinel card quotes further treatment." },
    { option: "axillary-rt", branches: [0], reason: "Axillary radiotherapy after sentinel macrometastases is quoted on the sentinel card, from NG101 1.4.12." },
    { option: "no-further-axilla", branches: [0], reason: "That discussion follows sentinel biopsy and conservation, after the operation this aid is read before." },
    { option: "whole-breast", branches: [0], reason: "The radiotherapy after conservation card quotes NG101's schedules wherever conservation is open." },
    { option: "omit-breast", branches: [0], reason: "The omission card is shown where the reader says they meet NG101's very low risk definition." },
    { option: "pmrt", branches: [0], reason: "The radiotherapy after mastectomy card quotes NG101's rules wherever mastectomy is the plan." },
    { option: "omit-pmrt", branches: [0], reason: "The radiotherapy after mastectomy card quotes NG101 1.13.12 on low risk with its other rules." },
  ],
  toolQuestions: reference.questions,
  notes: reference.notes,
  links: reference.links,
  asOf: reference.asOf,
};
