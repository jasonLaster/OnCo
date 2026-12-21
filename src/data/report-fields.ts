import { siteContentData } from "@/lib/convex-site";

/**
 * Pathology report reader: the fields that appear on a pathology or staging report for six common cancer
 * groups, each mapped to a glossary term, an input shape, and plain-language readings.
 *
 * Rules:
 *  - Numeric cut-offs appear only where the cited source states them (ASCO/CAP, ISUP, IKWG, Lugano, IMWG,
 *    AJCC via CAP protocols, drug labels). Otherwise the reading is qualitative.
 *  - `termId` must be an existing glossary term; `cancers` must be existing cancer ids. Both are validated at
 *    build by src/app/report-reader/page.tsx and by src/lib/report-fields.test.ts.
 *  - Readings are evaluated in order; the first matching rule wins. A rule of `{ any: true }` is the fallback.
 */
export type ReportForm = "breast" | "prostate" | "colorectal" | "lung" | "lymphoma" | "myeloma";

export type FieldInput =
  | { kind: "number"; unit?: string; min?: number; max?: number; step?: number }
  | { kind: "select"; options: Array<{ value: string; label: string }> }
  | { kind: "text"; placeholder?: string };

export type Rule = { lt?: number; lte?: number; gt?: number; gte?: number; eq?: string | number; in?: string[]; any?: true };

export type Reading = {
  when: Rule;
  /** What the value means, in plain language. */
  means: string;
  /** What it changes about treatment or follow-up. */
  changes?: string;
};

export type ReportField = {
  id: string;
  form: ReportForm;
  /** As printed on reports. */
  label: string;
  /** Where on the report it appears or what it is short for. */
  hint?: string;
  /** Glossary term id (validated). */
  termId: string;
  input: FieldInput;
  readings: Reading[];
  source: { label: string; url: string };
};

const _data = siteContentData<{
  REPORT_FORMS: Array<{ id: ReportForm; label: string; cancers: string[]; intro: string }>;
  REPORT_FIELDS: ReportField[];
}>("clinical-guide/report-fields");

export const REPORT_FORMS: Array<{ id: ReportForm; label: string; cancers: string[]; intro: string }> = _data.REPORT_FORMS;
export const REPORT_FIELDS: ReportField[] = _data.REPORT_FIELDS;

/** Evaluate one rule against a value. Numbers use the numeric bounds; strings use `eq`/`in`. */
export function ruleMatches(rule: Rule, value: string | number): boolean {
  if (rule.any) return true;
  if (typeof value === "number") {
    if (Number.isNaN(value)) return false;
    if (rule.lt !== undefined && !(value < rule.lt)) return false;
    if (rule.lte !== undefined && !(value <= rule.lte)) return false;
    if (rule.gt !== undefined && !(value > rule.gt)) return false;
    if (rule.gte !== undefined && !(value >= rule.gte)) return false;
    if (rule.eq !== undefined && value !== Number(rule.eq)) return false;
    if (rule.in !== undefined && !rule.in.includes(String(value))) return false;
    return rule.lt !== undefined || rule.lte !== undefined || rule.gt !== undefined || rule.gte !== undefined || rule.eq !== undefined || rule.in !== undefined;
  }
  if (rule.eq !== undefined) return String(rule.eq) === value;
  if (rule.in !== undefined) return rule.in.includes(value);
  return false;
}

/** The first reading whose rule matches; readings are ordered from lowest to highest. */
export function readField(field: ReportField, raw: string): Reading | undefined {
  if (raw === "" || raw === undefined) return undefined;
  const value: string | number = field.input.kind === "number" ? Number(raw) : raw;
  if (field.input.kind === "number" && Number.isNaN(value as number)) return undefined;
  return field.readings.find((r) => ruleMatches(r.when, value));
}
