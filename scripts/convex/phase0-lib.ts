import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { z } from "zod";
import { PaperResultSchema, type PaperResult } from "@/lib/paper-result";

/** The parse `src/data/paper-results.ts` ends with. A corpus rebuilt from an edition goes through the same one. */
export const Corpus = z.record(z.string().regex(/^\d+$/), z.array(PaperResultSchema).min(1));

/** `paperResults` from a file `evidence.py materialise` wrote: `{ "<pmid>": [row, ...] }`, gzipped or not. */
export function rebuild(file: string): Record<string, PaperResult[]> {
  const bytes = readFileSync(file);
  return Corpus.parse(JSON.parse((file.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString("utf8")));
}

/** Keys present with the value undefined, which JSON cannot carry and the identity fingerprint can see. */
export function undefinedKeys(value: unknown, path = ""): string[] {
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, v]) => v === undefined ? [path + "." + key] : undefinedKeys(v, path + "." + key));
}
