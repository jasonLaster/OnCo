/** Written-answer prototype (preview only, not clinician-reviewed). Shared types. */

export type SyntheticChart = {
  id: string;
  /** Only invented patients may enter the generator. */
  synthetic: true;
  question: string;
  notes: [heading: string, text: string][];
};

export const PARTS = [
  { key: "decides", heading: "What decides it" },
  { key: "evidence", heading: "What the evidence shows and does not show" },
  { key: "week", heading: "What to do this week" },
  { key: "ask", heading: "What to ask at the appointment" },
] as const;
export type PartKey = (typeof PARTS)[number]["key"];
export type AnswerParts = Record<PartKey, string>;

export type IdentifierKind = "pmid" | "nct" | "doi" | "pmcid" | "label";
export type CitedIdentifier = {
  kind: IdentifierKind;
  /** Normalised, for example "PMID:35665782" or "NCT03734029". */
  id: string;
  start: number;
  /** The trial name written just before the identifier, when there is one. */
  studyName?: string;
  /** A PubMed link whose target is a different PMID from the one written. */
  linkTarget?: string;
};

export type FigureKind = "hazard-ratio" | "interval" | "duration" | "percent" | "count";
export type CitedFigure = {
  kind: FigureKind;
  text: string;
  start: number;
  values: number[];
  /** Decimal places written for each value: a source number matches when it rounds to the written one. */
  decimals: number[];
  unit?: "months" | "years" | "weeks" | "percent";
  approximate: boolean;
  /** Extra distance allowed either side, in the value's own unit ("3 in 10" can only mean 25 to 35 percent). */
  slack?: number;
  sentence: string;
  /** Identifiers this figure is attributed to, and how close to it they were written. */
  sources: string[];
  binding: "sentence" | "block" | "section" | "document" | "none";
};

export type SourceText = { part: "title" | "abstract" | "full-text" | "registry" | "edition"; text: string };
export type SourceRecord = {
  id: string;
  /** "unreachable" means the lookup failed, which says nothing about whether the identifier is real. */
  state: "found" | "missing" | "unreachable";
  title?: string;
  year?: string;
  journal?: string;
  retracted?: boolean;
  /** ClinicalTrials.gov overall status. */
  trialStatus?: string;
  linkedTrials: string[];
  texts: SourceText[];
  /** True when the full paper was read, so a missing number is evidence of an error rather than of a short abstract. */
  readInFull: boolean;
  url: string;
};

export type CheckStatus =
  | "verified"
  /** Follows by simple arithmetic from a number in the source, for example "36% lower" from HR 0.64. */
  | "derived"
  /** Printed in another study the answer cites, but not in the one it is attributed to. */
  | "wrong-source"
  /** The cited paper was read in full and does not contain the number. */
  | "mismatch"
  /** Only an abstract or registry entry could be read, and the number is not in it. */
  | "unverified"
  /** No PMID, NCT or DOI to check it against. */
  | "no-source"
  | "missing-record"
  | "wrong-study"
  | "retracted"
  | "status-conflict"
  | "unreachable";

export type Finding = {
  subject: "identifier" | "figure";
  status: CheckStatus;
  /** The words in the answer. */
  text: string;
  start: number;
  kind: IdentifierKind | FigureKind;
  /** The identifier that settled it, or that it was checked against. */
  source?: string;
  detail: string;
  /** What the source prints, for the reader and for repair. */
  excerpt?: string;
};

export type VerificationReport = {
  findings: Finding[];
  studies: { id: string; title?: string; year?: string; journal?: string; url: string; state: SourceRecord["state"] }[];
  counts: { identifiers: number; figures: number; confirmed: number; flagged: number };
  words: number;
  /** "clear" only when every identifier and figure was confirmed. */
  verdict: "clear" | "flagged" | "nothing-to-check";
};

export const isConfirmed = (s: CheckStatus) => s === "verified" || s === "derived";
