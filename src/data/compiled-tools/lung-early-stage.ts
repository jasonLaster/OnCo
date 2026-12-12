import { lungEarlyStageTool as reference } from "@/data/decision-tools/lung-early-stage";
import { nsclcEarlyLocal } from "@/data/reasoning/nsclc-early-local";
import { nsclcResected } from "@/data/reasoning/nsclc-resected";
import type { CardSpec, CompileConfig, CompiledQuestion, QuoteRef } from "@/lib/reasoning/decision-compiler";
import type { Dimension } from "@/lib/reasoning/situation";

/**
 * THE AID FOR LUNG CANCER THAT HAS NOT SPREAD, COMPILED FROM THREE DECISION MODELS (compiler G4).
 *
 * Compiled from `nsclc-early-local-decision` (src/data/reasoning/nsclc-early-local/decision.ts), the primary model: NICE
 * NG122's surgery and radiotherapy aimed at cure. It also reads `nsclc-resected-adjuvant-decision` for treatment around
 * surgery and `nsclc-stage3-decision` for chemoradiotherapy and durvalumab when the cancer cannot be removed. It
 * replaces the hand-written aid in src/data/decision-tools/lung-early-stage.ts, which stays as the reference it is
 * proved equal to (src/data/decision-tools/lung-early-stage.test.ts): the same 14 cards in the same order on all 18
 * combinations of answers, each showing as applying, in the browser as on the server.
 *
 * What the graph decides. Eight cards are options, each judged against its home model. From the local model: a lobectomy
 * for stage 1 to 2a with normal breathing tests; a smaller operation or SABR when they are reduced; SABR when any
 * operation is declined; chemoradiotherapy for operable stage 2b to 3 when the operation is declined, and radical
 * radiotherapy when the cancer cannot be removed, each read only for its stage (G4a) and applying while the team has not
 * yet judged combined treatment suitable, as both cards say (G4c); and the tests before treatment, which apply to
 * everyone. From the resection model, the two courses that start before surgery and continue after it (KEYNOTE-671,
 * AEGEAN), applying while the timing, the EGFR and ALK results and the staging edition are open, as the card asks for
 * them. From the stage 3 model, durvalumab after concurrent chemoradiotherapy, applying while the response, the PD-L1
 * score and the driver result are open, as the card's words state them. The rest are companions.
 *
 * Stage. The stage question places a reader in each model's terms: stage 1 to 2a is IA, IB or IIA; operable stage 2b to
 * 3 is stage II, IIIA or IIIB, with II unsplit as the resection trials stage it (src/lib/reasoning/situation.ts keeps
 * that II apart from IIA and IIB); stage 3 that cannot be removed is IIIA or IIIB.
 *
 * Every quote is a line of NG122 as the graph holds it. Three differ from the reference only in NICE's typography: the
 * diagnosis chapter's non-breaking hyphens in PET-CT, and the space the management chapter's subscript leaves in
 * "VO 2 max". The test pins them. The words a reader sees (titles, meanings, questions, links, notes) are the
 * reference's, read from it, and the claims each card rests on are the reference card's, read from the slices'
 * consumers in the registry's order; neither is retyped here.
 */

const MANAGEMENT = reference.guideline.url;
const DIAGNOSIS = "https://www.nice.org.uk/guidance/ng122/chapter/Diagnosis-and-staging";
const NURSES = "https://www.nice.org.uk/guidance/ng122/chapter/Support-from-clinical-nurse-specialists";
// The registry lists the local slice before the resection slice; a card's claims keep that order.
const consumers = [...nsclcEarlyLocal.consumers, ...nsclcResected.consumers].filter((u) => u.tool === reference.id);

/** A line of a claim: `line` indexes its evidence. */
const at = (claim: string, line = 0): QuoteRef => ({ claim, line });

/** The reference card's words, safety annotations and claims, with the quotes given here. */
const card = (id: string, quotes: QuoteRef[]): Pick<CardSpec, "id" | "title" | "meaning" | "questions" | "links" | "safety" | "claims" | "quotes"> => {
  const c = reference.cards.find((x) => x.id === id);
  const claims = [...new Set(consumers.filter((u) => u.card === id).flatMap((u) => u.claims))];
  if (!c || !claims.length) throw new Error(`lung-early-stage: no reference card, or no consumer, for ${id}`);
  return {
    id, title: c.title, meaning: c.meaning, ...(c.questions ? { questions: c.questions } : {}), ...(c.links ? { links: c.links } : {}),
    safety: { tone: c.tone, action: c.action, ...(c.intensity ? { intensity: c.intensity } : {}), ...(c.subject ? { subject: c.subject } : {}), ...(c.qualifies ? { qualifies: c.qualifies } : {}), ...(c.supportingClaim ? { supportingClaim: c.supportingClaim } : {}) },
    claims,
    quotes,
  };
};

const question = (id: string, set: (value: string) => Partial<Record<Dimension, string[]>>): CompiledQuestion => {
  const i = reference.inputs.find((x) => x.id === id);
  if (!i) throw new Error(`lung-early-stage: no reference question ${id}`);
  return {
    id: i.id, label: i.label, hint: i.hint, icon: i.icon, ...(i.unknownValue ? { unknownValue: i.unknownValue } : {}),
    options: i.options.map((o) => ({ value: o.value, label: o.label, hint: o.hint, ...(o.riskFeature ? { riskFeature: true as const } : {}), set: set(o.value) })),
  };
};

const STAGE: Record<string, Partial<Record<Dimension, string[]>>> = {
  "stage1-2a": { lungStage: ["IA", "IB", "IIA"], resectability: ["resectable"] },
  "stage2b-3-operable": { lungStage: ["II", "IIIA", "IIIB"], resectability: ["resectable"] },
  "stage3-unresectable": { lungStage: ["IIIA", "IIIB"], resectability: ["locally-advanced"] },
};

// NG122 claims of the local slice.
const LOBECTOMY = "nsclc-ng122-lobectomy";
const SUBLOBAR = "nsclc-ng122-sublobar-or-sabr";
const SABR = "nsclc-ng122-sabr";
const CRT = "nsclc-ng122-chemoradiotherapy";
const RADICAL_RT = "nsclc-ng122-radical-rt";
const ASSESSMENT = "nsclc-ng122-lung-assessment";
const RISK = "nsclc-ng122-operative-risk";
const PET_CT = "nsclc-ng122-pet-ct";
const SMOKING = "nsclc-ng122-smoking";
const THORACIC_TEAM = "nsclc-ng122-thoracic-team";
const NURSE = "nsclc-ng122-nurse";
// NG122 claims of the resection slice.
const NEOADJUVANT = "nsclc-ng122-neoadjuvant-immunotherapy";
const ADJUVANT = "nsclc-ng122-adjuvant-chemotherapy";
const TRIMODALITY = "nsclc-ng122-trimodality-timing";
const THRESHOLDS = "nsclc-ng122-lung-function-thresholds";
const SCHEDULES = "nsclc-ng122-radiotherapy-schedules";
const DURVALUMAB = "nsclc-ng122-durvalumab-after-chemoradiotherapy";
const CARDIAC = "nsclc-ng122-cardiac-thresholds";

/** Both radiotherapy cards are read before the team has judged whether combined treatment can be given. */
const SUITABILITY = "The card's words leave to the team whether chemotherapy can be combined with radiotherapy, and NICE asks it to weigh the extra toxicity; the aid does not ask it.";

// Reading order is the reference's for every combination of answers: the card for the main route at the reader's stage,
// then the assessment by both specialists, the routes when the cancer cannot be removed, the breathing tests, the risk
// of the operation, and what every reader is told.
export const LUNG_EARLY_STAGE_CARDS: CardSpec[] = [
  { ...card("sabr-if-declining-surgery", [at(SABR), at(SABR, 1), at(SABR, 2)]), option: "nsclc-early-sabr-declining-surgery" },
  { ...card("lobectomy-offer", [at(THRESHOLDS, 1), at(LOBECTOMY), at(LOBECTOMY, 1), at(LOBECTOMY, 2)]), option: "nsclc-early-lobectomy" },
  { ...card("sublobar-or-sabr", [at(SUBLOBAR), at(SUBLOBAR, 1)]), option: "nsclc-early-sublobar-or-sabr" },
  // Declining an operation for operable disease; the unresectable reader's chemoradiotherapy is the stage 3 model's card.
  {
    ...card("chemoradiotherapy-if-declining-surgery", [at(CRT), at(DURVALUMAB)]),
    option: "nsclc-early-radical-crt", branches: [1], when: { stage: ["stage2b-3-operable"] },
    appliesWhileOpen: { dimensions: ["nsclcCrt"], reason: SUITABILITY },
  },
  {
    ...card("perioperative-treatment", [at(NEOADJUVANT), at(NEOADJUVANT, 1), at(ADJUVANT), at(TRIMODALITY)]),
    options: ["opt-nsclc-pembrolizumab", "opt-nsclc-durvalumab"], when: { stage: ["stage2b-3-operable"], surgery: ["considering"] },
    appliesWhileOpen: {
      dimensions: ["phase", "driverAlteration", "stagingEdition"],
      reason: "The card asks about treatment before and after surgery and when the EGFR and ALK results will be available, and leaves the stage at operation to the pathology report.",
    },
  },
  { ...card("assessed-by-both", [at(THORACIC_TEAM), at(THORACIC_TEAM, 1)]), companion: { stage: ["stage2b-3-operable"] } },
  {
    ...card("chemoradiotherapy-then-durvalumab", [at(CRT), at(DURVALUMAB)]),
    option: "siii-pacific",
    appliesWhileOpen: {
      dimensions: ["nsclcCrt", "pdl1TumourCells", "driverAlteration"],
      reason: "The card says immunotherapy follows only if the scan after chemoradiotherapy shows no progression and PD-L1 is on 1 percent or more of tumour cells, and asks whether an EGFR change alters what follows.",
    },
  },
  {
    ...card("radical-radiotherapy-alternative", [at(RADICAL_RT), at(SCHEDULES), at(RADICAL_RT, 1)]),
    option: "nsclc-early-radical-rt", when: { stage: ["stage3-unresectable"] },
    appliesWhileOpen: { dimensions: ["nsclcCrt"], reason: SUITABILITY },
  },
  { ...card("predicted-postop-low", [at(THRESHOLDS), at(ASSESSMENT, 2), at(THRESHOLDS, 1)]), companion: { lung: ["reduced"] } },
  { ...card("lung-function-tests", [at(ASSESSMENT), at(THRESHOLDS, 2), at(ASSESSMENT, 1)]), option: "nsclc-early-lung-function-tests" },
  { ...card("thoracoscore-consent", [at(RISK), at(CARDIAC, 1)]), companion: { stage: ["stage1-2a", "stage2b-3-operable"], surgery: ["considering"] } },
  { ...card("pet-ct-first", [at(PET_CT), at(PET_CT, 1)]), companion: {} },
  { ...card("stop-smoking", [at(SMOKING), at(SMOKING, 1), at(SMOKING, 2)]), companion: {} },
  { ...card("team", [at(NURSE), at(THORACIC_TEAM)]), companion: {} },
];

/** Options no card shows, by model, and why. */
const RESECTION_UNCARDED = "The aid is read before treatment starts; what follows the operation is decided on the pathology report, the driver result and the chemotherapy given, which the card on treatment around surgery asks about.";
const STAGE3_UNCARDED = "The card for disease that cannot be removed quotes NICE's chemoradiotherapy and durvalumab; the other routes after chemoradiotherapy turn on the schedule, the response and the driver result, which the team reads.";

export const lungEarlyStageCompiledConfig: CompileConfig = {
  toolId: reference.id,
  status: "served",
  models: ["nsclc-resected-adjuvant-decision", "nsclc-stage3-decision"],
  cancerId: reference.cancerId,
  entityIds: reference.entityIds,
  title: reference.title,
  short: reference.short,
  lede: reference.lede,
  icon: reference.icon,
  guideline: reference.guideline,
  // Every quote is NG122's, cited under the reference's labels for its three chapters.
  citeAs: {
    [MANAGEMENT]: reference.guideline,
    [DIAGNOSIS]: reference.sources.find((s) => s.url === DIAGNOSIS)!,
    [NURSES]: reference.cards.flatMap((c) => c.quotes).find((q) => q.source.url === NURSES)!.source,
  },
  sources: reference.sources,
  questions: [
    question("stage", (v) => STAGE[v]),
    question("lung", (v) => ({ lungFunctionAssessment: [v] })),
    question("surgery", (v) => ({ lungSurgeryStance: [v] })),
  ],
  unasked: [
    { dimension: "nsclcCrt", label: "Whether chemoradiotherapy can be given, and how it went", reason: "The team judges whether combined treatment is suitable; the radiotherapy cards say so, and the card after chemoradiotherapy names the scan that decides what follows." },
    { dimension: "phase", label: "Before or after the operation", reason: "The card on treatment around surgery covers treatment before the operation, after it, or both, and asks which the team proposes." },
    { dimension: "driverAlteration", label: "The EGFR and ALK results", reason: "The card on treatment around surgery asks when they will be available, and the card after chemoradiotherapy asks whether an EGFR change alters what follows." },
    { dimension: "pdl1TumourCells", label: "The PD-L1 score", reason: "The card after chemoradiotherapy names NICE's PD-L1 threshold for durvalumab and asks for the score." },
    { dimension: "adjuvantChemotherapy", label: "Whether chemotherapy was given after the operation", reason: "The aid is read before treatment starts; what follows chemotherapy after surgery is decided on the pathology report." },
    { dimension: "stagingEdition", label: "The edition of the staging system", reason: "The trials of treatment around surgery staged by different editions; the team reads the stage from the scans and the pathology report." },
  ],
  cards: LUNG_EARLY_STAGE_CARDS,
  listOrder: reference.cards.map((c) => c.id),
  uncarded: [
    { option: "nsclc-stage-ii-surgery", branches: [0], reason: "The aid groups IIB with operable stage III and covers surgery there through the perioperative treatment and joint assessment cards." },
    { option: "nsclc-stage-ii-rt-review", branches: [0, 1], reason: "The aid does not separate stage II from III or establish that only radiotherapy is suitable. Its radical radiotherapy card quotes the stage III guidance." },
    { option: "nsclc-early-radical-crt", branches: [0], reason: "When the cancer cannot be removed, the card for chemoradiotherapy then durvalumab quotes NICE's chemoradiotherapy recommendation, read from the stage 3 model." },
    ...["opt-nsclc-osimertinib", "opt-nsclc-alectinib", "opt-nsclc-atezolizumab-pdl1-50", "opt-nsclc-atezolizumab-pdl1-1", "opt-nsclc-nivolumab", "opt-nsclc-cisplatin"].map((option) => ({ option, branches: [0], reason: RESECTION_UNCARDED })),
    ...["siii-review-pathway", "siii-review-egfr", "siii-low", "siii-laura", "siii-early", "siii-standard", "siii-high", "siii-sequential", "siii-gem", "siii-alk"].map((option) => ({ option, branches: [0], reason: STAGE3_UNCARDED })),
  ],
  toolQuestions: reference.questions,
  notes: reference.notes,
  links: reference.links,
  asOf: reference.asOf,
};
