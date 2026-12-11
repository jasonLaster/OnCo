import type { PaperInput } from "@/lib/schema";
import records from "./papers-fulltext-2026-12.json";

/**
 * One hundred papers read in full rather than from their abstracts (December 2026): neoadjuvant and metastatic
 * trials in triple-negative breast cancer, their biomarker substudies, ctDNA and imaging response studies, and the
 * CAR-T, CAR-NK and vaccine work behind the cellular therapy pages. Titles, journals, years, authors and identifiers
 * come from PubMed; every figure in a finding or a reported result was read from the article and is checked against
 * the sentence it came from (src/lib/paper-result.test.ts). Results are keyed by PubMed id in paper-results.json.
 *
 * These papers are where the paper and result types learned most of what they now hold: sample flow, biomarker
 * definitions and how a cutoff was chosen, subgroups and interaction tests, continuous summaries, correlations and
 * diagnostic accuracy, and the unit of analysis when it is not a patient.
 */
export const papersFulltext202612 = records as unknown as PaperInput[];
