import type { PaperInput } from "@/lib/schema";
import records from "./papers-fulltext-ovarian-2026-12.json";

/**
 * Ovarian, fallopian tube and primary peritoneal cancer papers read in full (December 2026): maintenance trials,
 * recurrence trials and biomarker studies. Titles, years, authors and identifiers come from PubMed; every figure in a
 * reported result was read from the article or its supplement and is kept beside the sentence or table row it came
 * from (src/lib/paper-result.test.ts). Results are keyed by PubMed id in paper-results-ovarian-2026-12.json.
 *
 * Three papers of the batch already had records (GOG 281, MIRASOL and the extracellular vesicle study); what their
 * full texts add is in fulltext-ovarian-facts.json and is applied as supplements (./spikes/ovarian-fulltext-papers.ts).
 */
export const papersFulltextOvarian202612 = records as unknown as PaperInput[];
