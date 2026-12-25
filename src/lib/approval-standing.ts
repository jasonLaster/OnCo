/**
 * What an approval row says today. `approvals` on a product record is a history: it holds uses that a regulator has
 * since withdrawn, uses whose label later changed, and health-technology appraisals (NICE) that refused the product.
 * The row's `indication` and `note` say so in words, and a dated regulatory event may say so for a use that has no
 * row. An event is never matched to a row: the EU row for aumolertinib is a second authorisation, granted in the same
 * year the first was revoked. Events are printed beside the rows instead (regulatoryCautions).
 * Every surface that prints approvals reads them through here, so none states a past or refused use as current.
 *
 * The wording rules only choose which heading a row is printed under. The row's own indication and note are printed
 * with it every time, so a row the rules misplace still carries what the record says. When the words are ambiguous
 * the row goes under "later withdrawal, change or limit", never under "ended" and never under a current approval.
 *
 * Pure and browser-safe: no corpus import.
 */
export type ApprovalRow = { region: string; year: number; indication: string; note?: string };
export type RegulatoryEvent = { date: string; type: string; region: string; note: string; indication?: string };
export type ApprovalSubject = { status?: string; approvals?: readonly ApprovalRow[]; regulatoryEvents?: readonly RegulatoryEvent[] };

/**
 * - `current`: a licence with nothing on the row against it.
 * - `changed`: the row records a withdrawal, removal, discontinuation or limit that may cover only part of it.
 * - `ended`: the whole use was withdrawn, expired or was replaced.
 * - `unconfirmed`: the product is recorded as withdrawn, and this row does not say whether it ended too.
 * - `recommended`, `not-recommended`: an appraisal by a body that does not license medicines (NICE, WHO).
 */
export type ApprovalStanding = "current" | "changed" | "ended" | "unconfirmed" | "recommended" | "not-recommended";

const APPRAISAL_BODY = /\b(?:NICE|WHO)\b/;

/** Text about an application that never became a licence, or a label statement, is not a change to the approved use. */
const NOT_THIS_USE = /[^.;()]*\bapplication\b[^.;()]*\bwithdrawn\b[^.;()]*|accelerated-approval statement was removed/gi;
const ENDED_NOTE = /^(?:(?:marketing )?authorisation (?:withdrawn|expired|lapsed|revoked)|approval withdrawn|withdrawn|no longer an approved use|removed from)\b/i;
const ENDED_NOTE_ANYWHERE = /\baccelerated approval\b[^.]{0,120}\bwithdrawn\b|\bFDA withdrew (?:the )?approval\b|\bfinal withdrawal\b/i;
/** "… after chemotherapy (accelerated; withdrawn 2012)", "… biopsy; withdrawn 12 April 2023", "…; treatment indication withdrawn". */
const ENDED_PARENTHESIS = /\([^()]*\b(?:withdrawn|expired|revoked)\b[^()]*\)\s*$/i;
const ENDED_CLAUSE = /;\s*(?:(?:this )?treatment indication (?:was )?)?withdrawn(?:\s+(?:\d|in\b)[^;]*)?\s*$/i;
const CHANGED = /\bwithdr(?:awn|ew|awal)\b|(?<!\bbe )\bremoved\b|\blapsed\b|\bexpired\b|\brevoked\b|\bsuspended\b|\bdiscontinued\b|\bno longer\b(?! required)|\bterminated\b|\bsuperseded\b|(?<!\bhad )\bnot recommended\b|\b(?:does|did) not recommend\b|\bdoes not list\b/i;

const isAppraisal = (row: ApprovalRow) => APPRAISAL_BODY.test(row.region);

export function approvalStanding(row: ApprovalRow, subject: ApprovalSubject): ApprovalStanding {
  const indication = row.indication.replace(NOT_THIS_USE, ""), note = (row.note ?? "").replace(NOT_THIS_USE, "").trim();
  if (isAppraisal(row)) {
    // The first sentence of the note is about this appraisal; later ones may cite an older one.
    if (/\bnot recommended\b/i.test(indication) || /^[^.]*\b(?:does not recommend|not recommended)\b/i.test(note)) return "not-recommended";
    return /\bwithdrawn\b|\bterminated\b/i.test(`${indication} ${note}`) ? "changed" : "recommended";
  }
  if (/^(?:withdrawn|historical)\b/i.test(indication) || ENDED_NOTE.test(note) || ENDED_NOTE_ANYWHERE.test(note) || ENDED_CLAUSE.test(indication)) return "ended";
  const tail = ENDED_PARENTHESIS.exec(indication);
  // A row that lists several uses, or whose parenthesis goes on to a current one, may be only partly withdrawn.
  if (tail && !indication.slice(0, tail.index).includes(";") && !/\bcurrent\b/i.test(tail[0])) return "ended";
  if (CHANGED.test(`${indication} ${note}`)) return "changed";
  return subject.status === "withdrawn" ? "unconfirmed" : "current";
}

export type StandingRow = { row: ApprovalRow; standing: ApprovalStanding };

/** Every approval row with its standing, newest first. */
export function approvalStandings(subject: ApprovalSubject): StandingRow[] {
  return [...(subject.approvals ?? [])].sort((a, b) => b.year - a.year).map((row) => ({ row, standing: approvalStanding(row, subject) }));
}

/** The licences, leaving out appraisals by bodies that do not license medicines; oldest first. */
export function licenceRows(subject: ApprovalSubject): StandingRow[] {
  return approvalStandings(subject).filter(({ row }) => !isAppraisal(row)).reverse();
}

/** The note as a reader sees it: without bare links, and without the sentences `drop` rejects. Empty when nothing is left. */
export function approvalNote(row: ApprovalRow, drop?: (sentence: string) => boolean): string {
  return readable(row.note, drop);
}

function readable(text: string | undefined, drop?: (sentence: string) => boolean): string {
  let t = (text ?? "").replace(/\(?https?:\/\/\S+/g, " ").replace(/\s+/g, " ").trim();
  if (drop) t = t.split(/(?<=[.!?])\s+(?=[A-Z0-9"(])/).filter((s) => !drop(s)).join(" ");
  return t.replace(/[\s.;,:]+$/, "");
}

/** "EGFR exon 20 insertion NSCLC after platinum (US 2021: Withdrawn 2023-24)". */
export function approvalText(row: ApprovalRow, drop?: (sentence: string) => boolean): string {
  const note = approvalNote(row, drop);
  return `${row.indication} (${row.region} ${row.year}${note ? `: ${note}` : ""})`;
}

const HEADING: Record<ApprovalStanding, (name: string) => string> = {
  current: (n) => `${n} is approved for`,
  changed: (n) => `Approvals of ${n} with a later withdrawal, change or limit on record`,
  ended: (n) => `Past approvals of ${n}, since withdrawn, expired or replaced`,
  unconfirmed: (n) => `OnCo lists ${n} as withdrawn; these approvals have no end date on the record`,
  recommended: (n) => `Recommendations recorded for ${n}, which are not licences`,
  "not-recommended": (n) => `Appraisals that did not recommend ${n}`,
};
const ORDER: ApprovalStanding[] = ["current", "changed", "ended", "unconfirmed", "recommended", "not-recommended"];

/** One sentence per standing, at most `max` rows in each with the rest counted. */
export function approvalSentences(name: string, subject: ApprovalSubject, opts: { max?: number; drop?: (sentence: string) => boolean } = {}): string[] {
  const all = approvalStandings(subject), max = opts.max ?? 4;
  return ORDER.flatMap((standing) => {
    const rows = all.filter((x) => x.standing === standing);
    if (!rows.length) return [];
    const more = rows.length > max ? `; and ${rows.length - max} older on the record` : "";
    return [`${HEADING[standing](name)}: ${rows.slice(0, max).map((x) => approvalText(x.row, opts.drop)).join("; ")}${more}.`];
  });
}

const CAUTION_EVENT: Record<string, string> = { withdrawal: "Withdrawal", crl: "Complete response letter (not approved)", "label-change": "Label change" };

/** Withdrawals and refusals (and label changes when asked for), newest first, with the use each one is about. */
export function regulatoryCautions(subject: ApprovalSubject, opts: { labelChanges?: boolean; drop?: (sentence: string) => boolean } = {}): string[] {
  return [...(subject.regulatoryEvents ?? [])]
    .filter((ev) => ev.type === "withdrawal" || ev.type === "crl" || (opts.labelChanges && ev.type === "label-change"))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((ev) => {
      const detail = [readable(ev.indication, opts.drop), readable(ev.note, opts.drop)].filter(Boolean).join(". ");
      return `${CAUTION_EVENT[ev.type]}, ${ev.region} ${ev.date}${detail ? `: ${detail}` : ""}`;
    });
}
