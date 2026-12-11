import { z } from "zod";
import { PaperResultSchema, type PaperResult } from "@/lib/paper-result";
import reviewed from "./paper-results.json";
import prostate from "./prostate-paper-results.json";

/**
 * PubMed-keyed results read from each article. Each result carries the verbatim sentence it came from,
 * and every number in it must appear in that sentence (src/lib/paper-result.test.ts).
 */
const batches: Record<string, unknown>[] = [reviewed, prostate];
const repeated = Object.keys(prostate).filter(pmid => pmid in reviewed);
if (repeated.length) throw new Error(`Results for ${repeated.join(", ")} are in two files`);
export const paperResults: Record<string, PaperResult[]> = z.record(z.string().regex(/^\d+$/), z.array(PaperResultSchema).min(1)).parse(Object.assign({}, ...batches));
