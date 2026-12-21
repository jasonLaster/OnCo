import { siteContentData } from "@/lib/convex-site";

/**
 * Open questions per target and technology: the unresolved problems a scientist, clinician or funder would want
 * listed before deciding what to work on. Cancers already carry `openProblems`; this file covers targets and
 * technologies, keyed by entity id.
 *
 * Each question says why it is unresolved, what evidence would settle it, which trials, papers, products and ideas
 * in the corpus bear on it, and names a source (a paper DOI or a registry record) for the framing. Stage is where
 * the answer has to come from: basic (mechanism), translational (biomarkers, models, early-phase), clinical
 * (randomised evidence) or implementation (delivery, access, regulation). Actor uses the idea vocabulary.
 *
 * Rendered on target dossiers and indexed at /open-questions/.
 */
export type QuestionStage = "basic" | "translational" | "clinical" | "implementation";

export type QuestionActor = "research" | "clinic" | "industry" | "regulator" | "payer" | "policy" | "patients" | "data" | "philanthropy" | "engineering";

export type OpenQuestion = {
  id: string;
  /** Target or technology id. */
  subject: string;
  question: string;
  why: string;
  wouldAnswer: string;
  stage: QuestionStage;
  actor: QuestionActor;
  /** Trials, papers, products, terms and ideas in the corpus that bear on the question. */
  refs: string[];
  source: { label: string; url: string };
};

const _data = siteContentData<{
  openQuestions: OpenQuestion[];
}>("catalog/open-questions");

export const openQuestions: OpenQuestion[] = _data.openQuestions;

export const questionsFor = (subject: string): OpenQuestion[] => openQuestions.filter((q) => q.subject === subject);

/**
 * The questions that name a record in `refs`: the reverse of a link only the question holds. An idea page lists the
 * open questions it bears on from this, since nothing can name a question back (a question is not a record).
 */
export const questionsNaming = (id: string): OpenQuestion[] => openQuestions.filter((q) => q.refs.includes(id));

/**
 * The questions that reach a bottleneck through the ideas attacking it: no question names a bottleneck, but 81 of
 * the 89 question-to-idea links name an idea that attacks one, so the bottleneck page can list them without anyone
 * typing a second link. Each question comes with the first of those ideas that names it, in the order given.
 */
export function questionsThrough(ideaIds: string[]): Array<{ question: OpenQuestion; via: string }> {
  const out = new Map<string, { question: OpenQuestion; via: string }>();
  for (const via of ideaIds) for (const question of questionsNaming(via)) if (!out.has(question.id)) out.set(question.id, { question, via });
  return [...out.values()];
}
