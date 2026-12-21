/**
 * Regulatory status of approved and late-stage products across seven regions.
 *
 *   US = FDA · EU = European Commission on EMA opinion · UK = MHRA · JP = PMDA/MHLW · CN = NMPA · AU = TGA · IN = CDSCO (DCGI)
 *
 * Rules: a region is recorded only when the status can be traced to a regulator page, an EPAR, a company
 * release, or the corpus' own sourced approvals. Absent = unknown/not researched, NOT "not approved".
 * `year` is the year of the first approval in that region for any oncology indication. EU EPAR pages
 * checked directly are marked `verified` and carry `verifiedOn` = EPAR_CHECKED, the date of the last check;
 * scripts/fetch-ema.ts re-checks every EU row against the EMA register weekly and moves the stamp forward when
 * all rows agree (per-row results in public/regional/verified.json). Japanese rows with a day-month note were read from
 * the PMDA "List of Approved Drugs" (REGION_META.JP.url, April 2004 onwards); UK rows sourced to a GOV.UK press notice
 * carry the notice URL. Other rows carry regulator search links.
 * "not-filed" is used only where a sponsor has publicly said so or where a product is regionally
 * exclusive by design (e.g. China-only PD-1 antibodies without ex-China filings).
 */
import { siteContentData } from "@/lib/convex-site";
import { productClass } from "@/lib/product-class";
import { REGIONS, REGION_META, type Region } from "@/lib/region-meta";

export type { Region };

export { REGIONS, REGION_META };

export type RegionalStatus = "approved" | "conditional" | "under-review" | "not-filed" | "withdrawn" | "rejected";

export type RegionalEntry = { status: RegionalStatus; year?: number; indication?: string; source?: string; note?: string; verified?: boolean; /** ISO date of the last check against the regulator (EU rows: the EMA register). */ verifiedOn?: string };

export type RegionalRow = Partial<Record<Region, RegionalEntry>>;

const _data = siteContentData<{
  EPAR_CHECKED: string;
  regionalApprovals: Record<string, RegionalRow>;
}>("guideline/regional-approvals");

/** Date the EU rows marked V() were last checked against the EMA register. Updated by scripts/fetch-ema.ts. */
export const EPAR_CHECKED: string = _data.EPAR_CHECKED;
export const regionalApprovals: Record<string, RegionalRow> = _data.regionalApprovals;

/** Convenience: which regions have an approval (approved or conditional). */
export function approvedRegions(row: RegionalRow): Region[] {
  return REGIONS.filter((r) => { const s = row[r]?.status; return s === "approved" || s === "conditional"; });
}

/**
 * Tests, devices and AI software carry no regional drug-approval row. The class comes from the one rule in
 * src/lib/product-class.ts. Until 30 October 2026 this was its own pattern, case-insensitive, with "kit" in it, so the KIT
 * kinase in a modality ("Small-molecule kinase inhibitor (BCR-ABL, KIT, PDGFRA)") made imatinib, sunitinib and six other
 * approved medicines read as diagnostics and skip the check.
 *
 * Imaging agents (PET and SPECT tracers, contrast agents, fluorescent surgical dyes) were exempt too until 3 November
 * 2026. They are licensed as medicines, by the FDA, the European Commission and the MHRA, so they are held to the same
 * check and carry rows above (owner, 1 November 2026).
 */
export function isDiagnostic(modality?: string): boolean {
  const c = productClass({ modality });
  return c === "test" || c === "device";
}

/** A product's own `approvals` field names a US or EU approval, so it counts as anchored even without a curated regional row. */
export function hasAnchorApproval(d: { approvals?: Array<{ region: string }> }): boolean {
  return (d.approvals ?? []).some((a) => /^(US|USA|United States|FDA|EU|Europe|European Union|EMA)$/i.test(a.region.trim()));
}

export function regionSpecific(row: RegionalRow): boolean {
  return !row.US && !row.EU && approvedRegions(row).length > 0;
}
