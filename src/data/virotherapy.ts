import { siteContentData } from "@/lib/convex-site";

/**
 * Oncolytic virotherapy: the registry behind /virotherapy/.
 *
 * A standalone typed registry, not graph entities. `refs` hold entity ids in the corpus, rendered
 * as links; everything else is text written from the primary literature. Every number here was read
 * from the paper named in `source`, checked against Europe PMC on 2026-09-25. Where a product is
 * often counted in this class but does not replicate, `replicates` is false and the row says so:
 * that distinction is the one most coverage of the field drops.
 */
export type OvSource = { label: string; url: string };

/** An approved or registered virus-based product, and what its evidence actually shows. */
export type OvProduct = {
  id: string;
  name: string;
  code?: string;
  brand?: string;
  virus: string;
  /** True oncolytic: replicates in the tumour. False: a replication-defective vector delivering a gene. */
  replicates: boolean;
  engineering: string;
  route: string;
  approval: string;
  evidence: string;
  /** What the trial showed: a local response, a response rate, or a survival benefit. */
  achieves: string;
  /** "local" where the demonstrated effect is confined to treated lesions or the treated organ. */
  reach: "local" | "systemic signal" | "survival benefit" | "not shown";
  refs: string[];
  sources: OvSource[];
};

/** A milestone in the field's history. */
export type OvMilestone = { year: string; what: string; detail: string; refs: string[]; sources: OvSource[] };

/** An engineering move: what is deleted, inserted, retargeted, or done about delivery. */
export type OvMove = {
  id: string;
  move: string;
  kind: "deletion" | "insertion" | "targeting" | "delivery";
  what: string;
  why: string;
  examples: string;
  refs: string[];
};

/** A programme that was tested properly and did not work, with the reason. */
export type OvFailure = {
  id: string;
  programme: string;
  virus: string;
  setting: string;
  design: string;
  outcome: string;
  lesson: string;
  refs: string[];
  sources: OvSource[];
};

/** One step of the 2024 self-experimentation protocol. */
export type OvCaseStep = { when: string; what: string; detail: string };

const _data = siteContentData<{
  whySelective: { plain: string[]; mechanism: string[]; sources: OvSource[]; };
  milestones: OvMilestone[];
  products: OvProduct[];
  moves: OvMove[];
  failures: OvFailure[];
  combination: { rationale: string; evidence: { label: string; finding: string; source: OvSource; }[]; verdict: string; };
  caseProtocol: OvCaseStep[];
  caseFindings: string[];
  caseLimits: string[];
  caseEthics: { authors: string[]; journal: string[]; ethicists: string[]; sources: OvSource[]; };
  openProblems: { id: string; title: string; body: string; }[];
}>("catalog/virotherapy");

export const whySelective: { plain: string[]; mechanism: string[]; sources: OvSource[]; } = _data.whySelective;
export const milestones: OvMilestone[] = _data.milestones;
export const products: OvProduct[] = _data.products;
export const moves: OvMove[] = _data.moves;
export const failures: OvFailure[] = _data.failures;
export const combination: { rationale: string; evidence: { label: string; finding: string; source: OvSource; }[]; verdict: string; } = _data.combination;
export const caseProtocol: OvCaseStep[] = _data.caseProtocol;
export const caseFindings: string[] = _data.caseFindings;
export const caseLimits: string[] = _data.caseLimits;
export const caseEthics: { authors: string[]; journal: string[]; ethicists: string[]; sources: OvSource[]; } = _data.caseEthics;
export const openProblems: { id: string; title: string; body: string; }[] = _data.openProblems;
