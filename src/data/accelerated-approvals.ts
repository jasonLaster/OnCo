import type { AcceleratedRow, AcceleratedTable } from "@/lib/accelerated";
import { siteAuxData } from "@/lib/convex-site";

/**
 * FDA oncology accelerated approvals and outcomes across the agency's four tables.
 * Loaded from the pinned Convex site dataset (`siteContent`, `aux/accelerated-approvals`).
 */
const _data = siteAuxData<{
  readOn: string;
  tables: AcceleratedTable[];
  approvals: Record<string, AcceleratedRow[]>;
  unmatched: AcceleratedRow[];
}>("accelerated-approvals");

/** The latest date the FDA says any of the four tables is current to; an open indication's interval is measured to it. */
export const ACCELERATED_READ_ON: string = _data.readOn;
export const ACCELERATED_TABLES: AcceleratedTable[] = _data.tables;
/** Accelerated-approval indications by corpus product id, oldest grant first. */
export const ACCELERATED_APPROVALS: Record<string, AcceleratedRow[]> = _data.approvals;
export const ACCELERATED_UNMATCHED: AcceleratedRow[] = _data.unmatched;
