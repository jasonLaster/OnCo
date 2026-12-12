import { pancreaticFirstTreatmentTool as reference } from "@/data/decision-tools/pancreatic-first-treatment";
import { pancreaticFirst } from "@/data/reasoning/pancreatic-first";
import type { CompileConfig, CompiledAnswer, QuoteRef } from "@/lib/reasoning/decision-compiler";

/**
 * THE PANCREATIC FIRST-TREATMENT AID, COMPILED FROM THE ARGUMENT GRAPH.
 *
 * Served at /tools/pancreatic-first-treatment/ in place of the hand-written aid in
 * src/data/decision-tools/pancreatic-first-treatment.ts, which stays as the reference this compile was proved equal to
 * (src/data/decision-tools/pancreatic-first-treatment.test.ts): the same cards in the same order with the same statuses
 * on all 24 combinations of answers, on the server and in the browser. Every quote is a graph line with its own source;
 * the hand-written passages the graph does not hold word for word are pinned in decision-compiler-batch2-more.test.ts.
 *
 * A scan describes the decision now. Cards about what could follow surgery or progression are companions, so they
 * cannot imply that either has already happened.
 */
const answers: Record<string, Record<string, CompiledAnswer["set"]>> = {
  stage: {
    resectable: { resectability: ["resectable"], phase: ["neoadjuvant"] },
    borderline: { resectability: ["borderline"], phase: ["neoadjuvant"] },
    "locally-advanced": { resectability: ["locally-advanced"] },
    metastatic: { resectability: ["metastatic"], phase: ["metastatic-first-line"] },
  },
  jaundice: { yes: { obstructiveJaundice: ["yes"] }, no: { obstructiveJaundice: ["no"] } },
  fitness: {
    fit: { treatmentFitness: ["fit"], performanceStatus: ["0-1"] },
    "less-fit": { treatmentFitness: ["less-fit"] },
    "not-fit": { treatmentFitness: ["not-fit"] },
  },
};

function card(id: string, ...lines: (string | [string, number])[]) {
  const c = reference.cards.find(x => x.id === id);
  const consumer = pancreaticFirst.consumers.find(x => x.card === id);
  if (!c || !consumer) throw new Error(`Missing pancreatic reference card or consumer ${id}`);
  const { title, meaning, questions, links, tone, action, intensity, subject, qualifies, supportingClaim } = c;
  const quotes: QuoteRef[] = lines.map(ref => typeof ref === "string"
    ? { claim: "panc-" + ref } : { claim: "panc-" + ref[0], line: ref[1] });
  return { id, title, meaning, questions, links, safety: { tone, action, intensity, subject, qualifies, supportingClaim }, claims: consumer.claims, quotes };
}

const operable = ["resectable", "borderline"];
const canCombine = ["fit", "less-fit"];

export const pancreaticFirstTreatmentCompiledConfig: CompileConfig = {
  status: "served", toolId: reference.id, cancerId: reference.cancerId, entityIds: reference.entityIds,
  title: reference.title, short: reference.short, lede: reference.lede, icon: reference.icon, guideline: reference.guideline,
  toolQuestions: reference.questions, notes: reference.notes, links: reference.links, asOf: reference.asOf,
  questions: reference.inputs.map(i => ({
    ...i, options: i.options.map(({ riskFeature, ...o }) => ({
      ...o, ...(riskFeature ? { riskFeature: true as const } : {}), set: answers[i.id][o.value],
    })),
  })),
  unasked: [],
  listOrder: reference.cards.map(c => c.id),
  cards: [
    { ...card("surgery-first", "nice-surgery", "norpact"), option: "panc-surgery-first" },
    { ...card("borderline-chemo-first", "nice-borderline", ["nice-borderline", 1], ["nice-borderline", 2], "espac5"), option: "panc-borderline-first" },
    { ...card("not-fit-for-surgery", "fitness"), option: "panc-reassess" },
    { ...card("resectable-jaundice-no-drain", "no-drain", ["no-drain", 1]), option: "panc-direct-resection" },
    { ...card("resectable-jaundice-stent", "drain-wait", ["drain-preop", 1], "drain-time"), option: "panc-biliary", branches: [0] },
    { ...card("jaundice-before-chemo-stent", "drain-preop", ["drain-preop", 1]), option: "panc-biliary", branches: [1] },
    { ...card("after-surgery-chemo", "nice-adjuvant", ["nice-adjuvant", 1], "nice-adjuvant-single", "adjuvant-os"), companion: { stage: operable, fitness: canCombine } },
    { ...card("bypass-if-unresectable-at-surgery", "bypass", ["bypass", 1]), companion: { stage: operable } },
    { ...card("locally-advanced-chemo", "nice-local", "nice-local-single", ["local-radiation", 2], "local-radiation", "fields"), option: "panc-local-combination" },
    { ...card("la-not-fit", "nice-local-single", "palliative"), option: "panc-local-single" },
    { ...card("metastatic-fit", "nice-met", "folfirinox-os", "mpact-os"), option: "panc-met-ff" },
    { ...card("metastatic-less-fit", "nice-less-fit", ["nice-less-fit", 1]), option: "panc-met-nab", branches: [1] },
    { ...card("metastatic-not-fit", "nice-single", "palliative"), option: "panc-met-single" },
    { ...card("unresectable-jaundice-stent", "drain-advanced", "drain-time", ["drain-time", 1]), option: "panc-biliary", branches: [2] },
    { ...card("second-line", "second-line", ["second-line", 1], ["second-line", 2], ["second-line", 3]), companion: { stage: ["metastatic"], fitness: canCombine } },
    { ...card("supportive-throughout", "support", ["support", 1], ["support", 3], ["support", 2]), option: "panc-supportive" },
    { ...card("team", "team", ["team", 1]), companion: {} },
  ],
  uncarded: [
    ...["panc-perioperative", "panc-chemoradiation"].map(option => ({
      option, branches: [0], reason: "The scan-specific cards discuss treatment before surgery in trials without selecting a trial regimen.",
    })),
    ...["panc-postop-modified", "panc-postop-gemcap", "panc-postop-single"].map(option => ({
      option, branches: [0], reason: "The after-surgery card looks ahead to a separate decision after recovery.",
    })),
    { option: "panc-local-device", branches: [0], reason: "The local combination card discusses tumour treating fields without assuming access." },
    { option: "panc-met-nab", branches: [0], reason: "The fit metastatic card discusses this alternative alongside FOLFIRINOX." },
    { option: "panc-met-nal", branches: [0], reason: "The original aid does not offer a separate NALIRIFOX discussion." },
  ],
};
