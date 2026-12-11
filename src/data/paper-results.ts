import { z } from "zod";
import { PaperResultSchema, type PaperResult } from "@/lib/paper-result";
import reviewed from "./paper-results.json";
import ovarian from "./paper-results-ovarian-2026-12.json";

/**
 * PubMed-keyed results read from each article. Each result carries the verbatim sentence it came from,
 * and every number in it must appear in that sentence (src/lib/paper-result.test.ts).
 * A later batch of papers keeps its own file, keyed the same way; no PubMed id appears in two files.
 */
export const paperResults: Record<string, PaperResult[]> = z.record(z.string().regex(/^\d+$/), z.array(PaperResultSchema).min(1)).parse({ ...reviewed, ...ovarian });
