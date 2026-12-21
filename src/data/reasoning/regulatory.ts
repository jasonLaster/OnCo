/**
 * Thin Convex-backed facade for the regulatory chain (`regulatoryRecords` table, 1,143 records).
 *
 * Reads materialized rows from `.convex-edition/site/` via `siteRegulatoryRecords()` and parses
 * them with `RegulatoryRecordSchema`. Regulatory practice claims are materialized directly inside
 * the pinned Convex edition's reasoning slices (`convexEdition().graph.slices`).
 */
import { siteRegulatoryRecords } from "@/lib/convex-site";
import type { ClaimInput } from "@/lib/reasoning/argument";
import { z } from "zod";

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const REGULATORY_AUTHORITIES = ["NICE", "FDA", "EMA"] as const;
export const REGULATORY_STATUSES = [
  "recommended", "optimized", "not-recommended", "terminated", "withdrawn", "superseded", "active-label", "guidance",
] as const;
export type RegulatoryStatus = (typeof REGULATORY_STATUSES)[number];

export const RegulatoryRecordSchema = z.strictObject({
  id,
  authority: z.enum(REGULATORY_AUTHORITIES),
  /** The regulator's own identifier: `TA886`, `NG131`, a label's DailyMed set id, a product name. */
  identifier: z.string().min(1),
  /**
   * recommended: NICE recommends it. optimized: recommended only in a stated subgroup or on stated terms ("only if").
   * not-recommended: NICE does not recommend it, or the EMA refused to authorise it. terminated: NICE made no recommendation because the company did not
   * submit, or NICE discontinued the appraisal. withdrawn: taken back, including an application the company withdrew. superseded: replaced by a later record. active-label: an approval or label in
   * force. guidance: a guideline, in force.
   */
  status: z.enum(REGULATORY_STATUSES),
  /** For a superseded record, the status it held while it was the current one. */
  inForceStatus: z.enum(REGULATORY_STATUSES).exclude(["superseded"]).optional(),
  /** When the status began, as precisely as the source says: `2023`, `2023-05`, `2023-05-02`. Absent when no source we hold dates it. */
  effectiveDate: z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/).optional(),
  /** The latest date a quote of this document was read from it. */
  checkedOn: isoDate,
  /** The record this one replaced. */
  supersedes: id.optional(),
  summary: z.string().min(1),
  /** Which indication or version a date covers, or why a date is missing. */
  note: z.string().min(1).optional(),
  url: z.httpUrl(),
  /** Claims with a quote of this document as evidence, or a defeater aimed at them that quotes it. */
  affectedClaims: z.array(id),
  /** Decision-tool cards (`tool#card`) that quote this document. */
  affectedToolCards: z.array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*#[a-z0-9]+(-[a-z0-9]+)*$/)),
}).refine(r => r.status !== "superseded" || r.inForceStatus !== undefined, "A superseded record says what it was while in force")
  .refine(r => r.effectiveDate !== undefined || r.note !== undefined, "A record with no effective date says why");
export type RegulatoryRecord = z.infer<typeof RegulatoryRecordSchema>;
export type RegulatoryRecordInput = z.input<typeof RegulatoryRecordSchema>;

function loadRegulatoryRecords(): RegulatoryRecord[] {
  const raw = siteRegulatoryRecords().map((row) => {
    const { derivedCancers: _cancers, derivedDrugs: _drugs, ...record } = row.payload as Record<string, unknown>;
    return record;
  });
  return z.array(RegulatoryRecordSchema).parse(raw);
}

/** Parsed once from Convex site cache, so a malformed record fails on import. */
export const REGULATORY_RECORDS: RegulatoryRecord[] = loadRegulatoryRecords();

/**
 * Regulatory practice claims are materialized inside `convexEdition().graph.slices` for every slice.
 * Kept as an empty export for compatibility with legacy callers that import the symbol.
 */
export const REGULATORY_CLAIMS: Partial<Record<string, ClaimInput[]>> = {};
