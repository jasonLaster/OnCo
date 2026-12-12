import { colorectalAdjuvantChemotherapyTool as reference } from "@/data/decision-tools/colorectal-adjuvant-chemotherapy";
import { colonAdjuvant } from "@/data/reasoning/colon-adjuvant";
import { rectalNeoadjuvant } from "@/data/reasoning/rectal-neoadjuvant";
import type { Answers } from "@/lib/decision-tool-core";
import type { CardSpec, CompileConfig, CompiledQuestion, QuoteRef } from "@/lib/reasoning/decision-compiler";
import type { Dimension } from "@/lib/reasoning/situation";

/**
 * THE COLORECTAL ADJUVANT CHEMOTHERAPY AID, COMPILED FROM TWO DECISION MODELS (compiler G4).
 *
 * Compiled from `colon-adjuvant-decision` (src/data/reasoning/colon-adjuvant/decision.ts), the primary model, and
 * `rectal-neoadjuvant-decision` (src/data/reasoning/rectal-neoadjuvant/decision.ts), to replace the hand-written aid in
 * src/data/decision-tools/colorectal-adjuvant-chemotherapy.ts, which stays as the reference it is proved equal to
 * (src/data/decision-tools/colorectal-adjuvant-chemotherapy.test.ts): the same 15 cards in the same order on all 24
 * combinations of answers, each showing as applying, in the browser as on the server.
 *
 * What the graph decides. Four cards are options, each judged against its home model: stage 3 colon cancer shows the
 * two IDEA options (3 months of CAPOX, 6 months of a doublet), applying while the T and N categories and mismatch
 * repair are open, as the card's words ask for them first (G4c); stage 3 rectal cancer after short-course
 * radiotherapy or nothing shows NICE's adjuvant offer, and after long-course chemoradiotherapy the model's option for
 * an individual review, each read only for its answers (G4a); and stage 1 rectal cancer shows the shared choice of
 * operation. In each the dimension of time (before or after the operation) is the card's own: the aid is read after
 * surgery, about the decision the pathology report opens. Stage 2, and stage 1 colon cancer, are where NG151 makes no
 * adjuvant recommendation; those cards say so and stand in for the coverage card (G4b). The rest are companions.
 *
 * Every quote is a line of NG151 as the graph holds it, a run of its words (`excerpt`), or the items of one of its
 * bulleted recommendations printed as a sentence (`join` with `joinWith: ", "`, as the reference prints them). Where
 * the reference quotes words the graph does not hold, the difference is pinned in the test.
 *
 * The words a reader sees (titles, meanings, questions, links, notes) are the reference's, read from it, and the claims
 * each card rests on are the reference card's, read from the two slices' consumers; neither is retyped here.
 */

const NG151_URL = reference.guideline.url;
const consumers = [...colonAdjuvant.consumers, ...rectalNeoadjuvant.consumers].filter((u) => u.tool === reference.id);

/** A line of a claim: `line` indexes its evidence; `more` adds an excerpt or a join. */
const at = (claim: string, line = 0, more: Omit<QuoteRef, "claim" | "line"> = {}): QuoteRef => ({ claim, line, ...more });
/** One bulleted recommendation, held one item per line from `first` to `last`, printed as the reference prints it. */
const items = (claim: string, first: number, last: number): QuoteRef => {
  const rest = Array.from({ length: last - first }, (_, i) => at(claim, first + i + 1));
  return at(claim, first, { join: rest, joinWith: ", " });
};

const OFFER = "colon-practice-ng151-stage3-offer";
const FOLLOW = "colon-practice-ng151-followup";
const SURGERY = "rectal-preoperative-offer";
const BOUNDARY = "rectal-after-crt-boundary";
const ADJUVANT = "rectal-adjuvant-offer";

/** The reference card's words, safety annotations and claims, with the quotes given here. */
const card = (id: string, quotes: QuoteRef[]): Pick<CardSpec, "id" | "title" | "meaning" | "questions" | "links" | "safety" | "claims" | "quotes"> => {
  const c = reference.cards.find((x) => x.id === id);
  const consumer = consumers.filter((u) => u.card === id);
  if (!c || consumer.length !== 1) throw new Error(`colorectal-adjuvant-chemotherapy: no reference card, or not one consumer, for ${id}`);
  return {
    id, title: c.title, meaning: c.meaning, ...(c.questions ? { questions: c.questions } : {}), ...(c.links ? { links: c.links } : {}),
    safety: { tone: c.tone, action: c.action, ...(c.intensity ? { intensity: c.intensity } : {}), ...(c.subject ? { subject: c.subject } : {}), ...(c.qualifies ? { qualifies: c.qualifies } : {}), ...(c.supportingClaim ? { supportingClaim: c.supportingClaim } : {}) },
    claims: consumer[0].claims,
    quotes,
  };
};

const question = (id: string, set?: (value: string) => Partial<Record<Dimension, string[]>>): CompiledQuestion => {
  const i = reference.inputs.find((x) => x.id === id);
  if (!i) throw new Error(`colorectal-adjuvant-chemotherapy: no reference question ${id}`);
  return {
    id: i.id, label: i.label, hint: i.hint, icon: i.icon, ...(i.unknownValue ? { unknownValue: i.unknownValue } : {}),
    options: i.options.map((o) => ({ value: o.value, label: o.label, hint: o.hint, ...(o.riskFeature ? { riskFeature: true as const } : {}), ...(set ? { set: set(o.value) } : {}) })),
  };
};

/**
 * Stage 3 and what came before the operation, as the reference reads them: NG151 writes its rectal adjuvant offer for
 * short-course radiotherapy or no preoperative treatment, and the preoperative answer is read for the rectum only.
 */
const stage3 = (a: Answers): string => {
  if (a.stage !== "stage3") return "not-stage3";
  if (a.site !== "rectum") return "colon";
  return a.preop === "chemoradiotherapy" ? "rectal-crt" : "rectal-short";
};
const AFTER_SHORT_OR_NONE = ["colon", "rectal-short"];

/** The card's words leave the time open: the aid is read after the operation, about what the pathology report opens. */
const AFTER_SURGERY = "The card is read after the operation, about the decision the pathology report opens, whichever side of surgery the guideline's wording sits.";

// Reading order is the reference's for every combination of answers: the stage 3 cards, then stage 2 and stage 1, then
// what every rectal reader is told, then monitoring, follow-up and the team.
export const COLORECTAL_ADJUVANT_CARDS: CardSpec[] = [
  {
    ...card("rectal-after-chemoradiotherapy", [at(BOUNDARY), at(BOUNDARY, 1)]),
    option: "rectal-after-crt", when: { stage3: ["rectal-crt"] },
    appliesWhileOpen: { dimensions: ["phase"], reason: AFTER_SURGERY },
  },
  {
    ...card("no-oxaliplatin", [
      at(OFFER, 0, { excerpt: "capecitabine in combination with oxaliplatin (CAPOX) for 3 months, or if this is not suitable either: oxaliplatin in combination with 5-fluorouracil and folinic acid (FOLFOX) for 3 to 6 months, or single-agent fluoropyrimidine (for example, capecitabine) for 6 months." }),
      at(OFFER, 2),
    ]),
    companion: { stage3: AFTER_SHORT_OR_NONE, oxaliplatin: ["not-suitable"] },
  },
  {
    ...card("colon-stage3-capox", [at(OFFER)]),
    options: ["opt-colon-capox-3m", "opt-colon-doublet-6m"],
    appliesWhileOpen: {
      dimensions: ["stageIIIRiskGroup", "mismatchRepair"],
      reason: "The card asks for the T and N categories and the mismatch repair result before a regimen or a length is chosen, and quotes NG151's whole stage 3 offer.",
    },
  },
  {
    ...card("rectal-stage3-capox", [at(ADJUVANT)]),
    option: "rectal-adjuvant", when: { stage3: ["rectal-short"] },
    appliesWhileOpen: { dimensions: ["phase"], reason: AFTER_SURGERY },
  },
  { ...card("duration-choice", [at(OFFER, 1)]), companion: { stage3: AFTER_SHORT_OR_NONE } },
  { ...card("off-label-note", [at("colon-practice-ng151-off-label")]), companion: { stage3: ["colon"] } },
  { ...card("rectal-off-label", [at(ADJUVANT, 2)]), companion: { stage3: ["rectal-short"] } },
  // NG151 makes no adjuvant recommendation for stage 2, or for stage 1 colon cancer: the cards say so.
  { ...card("stage2-no-recommendation", [at(BOUNDARY, 1)]), companion: { stage: ["stage2"] }, gap: true },
  { ...card("stage1-colon", [at(FOLLOW)]), companion: { site: ["colon"], stage: ["stage1"] }, gap: true },
  {
    ...card("stage1-rectal", [at("rectal-early-options"), at("rectal-early-options", 2)]),
    option: "rectal-early",
    appliesWhileOpen: { dimensions: ["phase"], reason: AFTER_SURGERY },
  },
  { ...card("rectal-lars", [items(SURGERY, 6, 10), at(SURGERY, 11)]), companion: { site: ["rectum"] } },
  { ...card("stoma-information", [items(SURGERY, 2, 3), items(SURGERY, 4, 5)]), companion: { site: ["rectum"] } },
  { ...card("dpd-and-monitoring", [at(OFFER, 2), items(FOLLOW, 1, 4)]), companion: { stage: ["stage2", "stage3"] } },
  { ...card("follow-up", [at(FOLLOW), items(FOLLOW, 5, 9)]), companion: {} },
  { ...card("team", [at(BOUNDARY, 1)]), companion: {} },
];

export const colorectalAdjuvantChemotherapyCompiledConfig: CompileConfig = {
  toolId: reference.id,
  status: "served",
  models: ["rectal-neoadjuvant-decision"],
  cancerId: reference.cancerId,
  entityIds: reference.entityIds,
  title: reference.title,
  short: reference.short,
  lede: reference.lede,
  icon: reference.icon,
  guideline: reference.guideline,
  // Every quote is NG151's, cited under the reference's label. No card quotes the OnCo rows the reference listed.
  citeAs: { [NG151_URL]: reference.guideline },
  sources: [reference.guideline],
  questions: [
    question("site", (v) => ({ primarySite: [v === "rectum" ? "rectum" : "colon"] })),
    question("stage", (v) => ({ clinicalStage: [v === "stage1" ? "I" : v === "stage2" ? "II" : "III"] })),
    question("preop"),
    question("oxaliplatin"),
  ],
  derived: [
    {
      id: "stage3", label: "Stage 3, and the treatment before the operation", from: ["site", "stage", "preop"],
      answers: [
        { value: "colon", set: {} },
        { value: "rectal-short", set: { rectalStageIIIPreop: ["none", "short-course-rt-alone"] } },
        { value: "rectal-crt", set: { rectalStageIIIPreop: ["long-course-crt"] } },
        { value: "not-stage3", set: {} },
      ],
      derive: stage3,
    },
  ],
  unasked: [
    { dimension: "stageIIIRiskGroup", label: "The T and N categories (pT4 or pN2, or neither)", reason: "Read from the pathology report: the stage 3 card asks for it before the length of treatment is chosen." },
    { dimension: "mismatchRepair", label: "The mismatch repair result", reason: "The stage 3 card asks for it before a regimen is chosen; the aid shows NG151's offer for every result." },
    { dimension: "ageBand", label: "Age 70 or older", reason: "Age is one of the factors NG151 names for the choice, weighed by the team with fitness for oxaliplatin, which the aid asks." },
    { dimension: "phase", label: "Before or after the operation", reason: "The aid is read after surgery, about the decision the pathology report opens." },
    { dimension: "rectalRapidoRisk", label: "The MRI high-risk features RAPIDO required", reason: "Treatment before rectal surgery is a decision made before the operation, which this aid is not about." },
    { dimension: "rectalProdige23", label: "The PRODIGE 23 entry criteria", reason: "Treatment before rectal surgery is a decision made before the operation, which this aid is not about." },
    { dimension: "rectalProspect", label: "The PROSPECT entry criteria", reason: "Treatment before rectal surgery is a decision made before the operation, which this aid is not about." },
    { dimension: "rectalResponse", label: "The response at restaging", reason: "Watch and wait after a complete response is a decision made before the operation, which this aid is not about." },
    { dimension: "performanceStatus", label: "Performance status", reason: "Scored by the team; NG151 names it among the factors for the choice of regimen." },
    { dimension: "treatmentFitness", label: "Fitness for intensive treatment before surgery", reason: "A clinical judgement the team makes about treatment before the operation, which this aid is not about." },
  ],
  cards: COLORECTAL_ADJUVANT_CARDS,
  listOrder: reference.cards.map((c) => c.id),
  uncarded: [
    { option: "opt-colon-atomic", branches: [0], reason: "NG151 makes no recommendation on immunotherapy after surgery; the stage 3 card asks for the mismatch repair result first." },
    { option: "opt-colon-fluoropyrimidine", branches: [0], reason: "NG151 makes no adjuvant recommendation for stage 2, and the stage 2 card says so rather than choosing a regimen." },
    { option: "opt-colon-fluoropyrimidine", branches: [1], reason: "The card for oxaliplatin not being suitable quotes NG151's single fluoropyrimidine at any age, for colon and rectal cancer." },
    { option: "opt-colon-dynamic", branches: [0], reason: "NG151 makes no adjuvant recommendation for stage 2; the stage 2 card names tumour DNA testing among its questions." },
    ...["rectal-standard", "rectal-short-course", "rectal-induction", "rectal-opra-induction", "rectal-consolidation", "rectal-selective", "rectal-dostarlimab", "rectal-surveillance"].map((option) => ({
      option, branches: [0], reason: "Treatment before rectal surgery, and watch and wait, are decided before the operation; this aid is read after it.",
    })),
  ],
  toolQuestions: reference.questions,
  notes: reference.notes,
  links: reference.links,
  asOf: reference.asOf,
};
