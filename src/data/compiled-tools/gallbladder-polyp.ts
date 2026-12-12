import { gallbladderPolypTool as reference } from "@/data/decision-tools/gallbladder-polyp";
import { gallbladderPolyp } from "@/data/reasoning/gallbladder-polyp";
import type { Answers } from "@/lib/decision-tool-core";
import type { CardSpec, CompileConfig, CompiledQuestion } from "@/lib/reasoning/decision-compiler";
import type { Dimension } from "@/lib/reasoning/situation";

/**
 * THE GALLBLADDER POLYP AID, COMPILED FROM THE ARGUMENT GRAPH.
 *
 * Served at /tools/gallbladder-polyp/ in place of the hand-written aid in src/data/decision-tools/gallbladder-polyp.ts,
 * which stays as the reference this compile was proved equal to (src/data/decision-tools/gallbladder-polyp.test.ts):
 * the same cards in the same order on all 576 combinations of answers, each showing as applying; the same questions,
 * with the same "not known" answer; and on every card the same words, grades, source, certainty, papers and claims.
 *
 * What the graph decides here, and the hand-written aid decided in code: which cards show is the eligibility rule of
 * `gallbladder-polyp-decision` (src/data/reasoning/gallbladder-polyp/decision.ts), and each quote is a line of the
 * 2022 joint guideline the graph holds word for word, with the grade the authors attached. The guideline lists its four
 * risk factors as separate lines, so the risk-factor card quotes each one as its own line, each with the grade.
 *
 * The words a reader sees (titles, meanings, questions, links, notes) are the reference aid's, read from it, and the
 * claims each card rests on are the reference card's, read from the slice's consumers; neither is retyped here.
 */

const FOLEY_PMC = "https://europepmc.org/article/PMC/PMC9038818";

const words = (id: string): Pick<CardSpec, "title" | "meaning" | "questions" | "links" | "safety" | "claims"> => {
  const c = reference.cards.find((x) => x.id === id);
  const consumer = gallbladderPolyp.consumers.find((u) => u.card === id);
  if (!c || !consumer) throw new Error(`gallbladder-polyp: no reference card or consumer ${id}`);
  return {
    title: c.title, meaning: c.meaning, ...(c.questions ? { questions: c.questions } : {}), ...(c.links ? { links: c.links } : {}),
    safety: { tone: c.tone, action: c.action, ...(c.subject ? { subject: c.subject } : {}), ...(c.supportingClaim ? { supportingClaim: c.supportingClaim } : {}) },
    claims: consumer.claims,
  };
};

const question = (id: string, set?: (value: string) => Partial<Record<Dimension, string[]>>): CompiledQuestion => {
  const i = reference.inputs.find((x) => x.id === id);
  if (!i) throw new Error(`gallbladder-polyp: no reference question ${id}`);
  return {
    id: i.id, label: i.label, hint: i.hint, icon: i.icon, ...(i.unknownValue ? { unknownValue: i.unknownValue } : {}),
    options: i.options.map((o) => ({ value: o.value, label: o.label, hint: o.hint, ...(o.riskFeature ? { riskFeature: true as const } : {}), ...(set ? { set: set(o.value) } : {}) })),
  };
};

/** The guideline's rule: any one of the four named factors. With none, an unreported shape leaves it uncertain. */
export const polypRiskOf = (a: Answers) => (a.age === "gt60" || a.psc === "yes" || a.asian === "yes" || a.shape === "sessile" ? "one-or-more" : a.shape === "unknown" ? "uncertain" : "none");
/** The model's growth course from the size now and the comparison with earlier scans. Reaching 10 mm outranks growth. */
export const polypGrowthOf = (a: Answers) => {
  const ge10 = a.size === "ge10";
  return ({ first: "first", stable: ge10 ? "stable-large" : "stable", grew: ge10 ? "reached" : "grew", gone: "gone" } as Record<string, string>)[a.course];
};

/** A recommendation quoted line by line: each line of the claim, each with the grade line the authors attached. */
const lines = (claim: string, at: number[], grade: number) => at.map((line) => ({ claim, line, grade }));

/**
 * The polyp measured unchanged has no answer for when it reached its size, or how long it has been watched: the
 * model reads both stable courses (and, at 10 mm or more, having just reached 10 mm). These two cards say so in their
 * own words, so they show as applying where only that is open, as the reference shows them.
 */
const GROWTH_OPEN = {
  "reached-10": "An unchanged polyp of 10 mm or more may or may not have reached that size during follow-up; the card says the measurement cannot tell and asks the team to compare earlier scans, and the size recommendation shows beside it.",
  "follow-up": "A polyp with no growth may be inside or past two years of follow-up; the card quotes both the scan schedule and the rule to stop after two years without growth.",
};

export const GALLBLADDER_POLYP_CARDS: CardSpec[] = [
  { id: "grew-2mm", option: "review-growth", quotes: lines("gbpolyp-review", [0], 1), ...words("grew-2mm") },
  { id: "surgery-10mm", option: "cholecystectomy", branches: [0], quotes: lines("gbpolyp-operate", [0], 1), ...words("surgery-10mm") },
  { id: "reached-10", option: "reached", quotes: lines("gbpolyp-reached", [0], 1), ...words("reached-10"), appliesWhileOpen: { derived: ["growth"], reason: GROWTH_OPEN["reached-10"] } },
  { id: "surgery-6-9-risk", option: "cholecystectomy", branches: [1], quotes: lines("gbpolyp-operate-risk", [0, 1, 2, 3, 4], 5), ...words("surgery-6-9-risk") },
  { id: "symptoms", option: "cholecystectomy", branches: [2], quotes: lines("gbpolyp-symptoms", [0], 1), ...words("symptoms") },
  {
    id: "follow-up", option: "surveillance",
    quotes: [...lines("gbpolyp-watch-mid", [0, 1], 3), ...lines("gbpolyp-watch-small", [1], 3), ...lines("gbpolyp-watch-mid", [2], 3)],
    ...words("follow-up"), appliesWhileOpen: { derived: ["growth"], reason: GROWTH_OPEN["follow-up"] },
  },
  { id: "no-follow-up", option: "discharge", branches: [0], quotes: lines("gbpolyp-discharge", [0], 1), ...words("no-follow-up") },
  { id: "gone", option: "discharge", branches: [1], quotes: lines("gbpolyp-gone", [0], 1), ...words("gone") },
  { id: "clarify-shape", companion: { shape: ["unknown"] }, lead: { course: ["gone"] }, quotes: lines("gbpolyp-operate-risk", [4], 5), ...words("clarify-shape") },
  { id: "ultrasound", option: "ultrasound", quotes: lines("gbpolyp-ultrasound", [0], 1), ...words("ultrasound") },
];

export const gallbladderPolypConfig: CompileConfig = {
  toolId: reference.id,
  status: "served",
  cancerId: reference.cancerId,
  entityIds: reference.entityIds,
  title: reference.title,
  short: reference.short,
  lede: reference.lede,
  icon: reference.icon,
  guideline: reference.guideline,
  // The guideline was read in its Europe PMC full text and is cited, as the reference cites it, by its DOI.
  citeAs: { [FOLEY_PMC]: reference.guideline },
  sources: reference.sources,
  questions: [
    question("size", (v) => ({ polypSizeBand: [v] })),
    question("course"),
    question("shape"),
    question("age"),
    question("psc"),
    question("asian"),
    question("symptoms", (v) => ({ polypSymptoms: [v === "yes" ? "unexplained-biliary" : "absent-or-explained"] })),
  ],
  derived: [
    {
      id: "risk", label: "Risk factors the guideline names (age over 60, PSC, Asian ethnicity, a sessile shape)", from: ["shape", "age", "psc", "asian"],
      answers: [{ value: "none", set: { polypRiskFactors: ["none"] } }, { value: "one-or-more", set: { polypRiskFactors: ["one-or-more"] } }, { value: "uncertain", set: { polypRiskFactors: ["uncertain"] } }],
      derive: polypRiskOf,
    },
    {
      id: "growth", label: "Whether the polyp grew, reached 10 mm or went during follow-up", from: ["size", "course"],
      answers: [
        { value: "first", set: { polypGrowth: ["first"] } },
        { value: "stable", set: { polypGrowth: ["stable-before-two-years", "stable-at-two-years"] } },
        { value: "stable-large", set: { polypGrowth: ["stable-before-two-years", "stable-at-two-years", "reached-10"] } },
        { value: "grew", set: { polypGrowth: ["grew-2mm-in-two-years"] } },
        { value: "reached", set: { polypGrowth: ["reached-10"] } },
        { value: "gone", set: { polypGrowth: ["gone"] } },
      ],
      derive: polypGrowthOf,
    },
  ],
  unstated: [{ dimension: "polypSurgery", values: ["fit-and-accepts"], reason: "Every recommendation in the guideline assumes the person is fit for, and accepts, surgery; the aid's notes say so." }],
  unasked: [],
  // Reading order (which cards show, and in what order) is the guideline's, above; the page lists every statement in
  // the reference's order, so its printed list does not move.
  cards: GALLBLADDER_POLYP_CARDS,
  listOrder: reference.cards.map((c) => c.id),
  uncarded: [{ option: "discharge", branches: [2, 3], reason: "Ending surveillance after two stable years is stated on the follow-up card, which quotes it." }],
  toolQuestions: reference.questions,
  notes: reference.notes,
  links: reference.links,
  asOf: reference.asOf,
};
