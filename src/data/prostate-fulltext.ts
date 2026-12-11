import type { EntityInput, PaperInput, TrialInput } from "@/lib/schema";
import newPapers from "./prostate-fulltext-papers.json";
import readings from "./prostate-fulltext-readings.json";
import trialRecords from "./prostate-fulltext-trials.json";
import facts from "./prostate-fulltext-trial-facts.json";

/**
 * Twenty-five prostate cancer papers read in full (December 2026). Thirteen had no record; twelve did. Titles,
 * journals, years, authors and identifiers come from PubMed, and every figure in a reported result is checked
 * against the sentence it came from (src/lib/paper-result.test.ts). Results are keyed by PubMed id in
 * prostate-paper-results.json.
 *
 * Most of the twelve existing records were written by scripts that matched a citation and copied the abstract, and
 * say so: they carry the `europepmc-ingest` tag, a placeholder reading and no findings. Those scripts' files are not
 * edited by hand, so the reading made from the full text is applied over them here (`applyProstateReading`).
 */
export const prostateFulltextPapers = newPapers as unknown as PaperInput[];
const prostateReadings = readings as unknown as Record<string, Partial<PaperInput>>;

type Facts = Record<string, { allocation?: unknown; arms?: unknown; sampleSize?: unknown; sourcePmids: string[] }>;
export const prostateTrialFacts = facts as unknown as Facts;
/** Registry-only records for trials these papers report and the corpus lacked. Generated from ClinicalTrials.gov. */
export const prostateFulltextTrials = trialRecords as unknown as TrialInput[];

/** Text that stands for the whole record: on a stub it is a placeholder, so the reading replaces it. */
const REPLACED_ON_STUBS = ["tldr", "summary", "whatItMeans", "caveats", "paperType", "asOf"];

const union = (a: unknown[], b: unknown[]) => {
  const seen = new Set<string>();
  return [...a, ...b].filter(x => { const k = JSON.stringify(x); if (seen.has(k)) return false; seen.add(k); return true; });
};

/**
 * Apply a full-text reading to the record another file owns. On a stub the placeholder prose is replaced and the
 * ingest tag dropped, since the summary is no longer a copied abstract. On a record an editor wrote, only missing
 * fields are filled and its prose, findings and caveats stand.
 */
export function applyProstateReading(e: EntityInput): EntityInput {
  const reading = e.kind === "paper" ? prostateReadings[e.id] : undefined;
  if (!reading) return e;
  const stub = (e.tags ?? []).includes("europepmc-ingest");
  const out: Record<string, unknown> = { ...e };
  for (const [key, value] of Object.entries(reading)) {
    const current = out[key];
    if (stub && REPLACED_ON_STUBS.includes(key)) out[key] = value;
    else if (!stub && (key === "findings" || key === "caveats" || key === "links")) continue;
    else if (Array.isArray(value)) out[key] = union((current as unknown[] | undefined) ?? [], value);
    else if (current === undefined) out[key] = value;
  }
  if (stub) out.tags = (e.tags ?? []).filter(t => t !== "europepmc-ingest");
  return out as EntityInput;
}
