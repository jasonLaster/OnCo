import type { Paper } from "@/lib/schema";
import readings from "./paper-readings.json";

/** The version of the text read for a paper, keyed by PubMed id, where the paper's own record does not say.
 * An entry is an author manuscript when PubMed Central holds the article only in an author-manuscript collection
 * and the paper's full-text quotes were found in that text. `accessed` is the day of that check.
 * A figure known to differ from the published article is named in `note`, never changed here.
 */
export const paperReadings = readings as Record<string, NonNullable<Paper["reading"]>>;
