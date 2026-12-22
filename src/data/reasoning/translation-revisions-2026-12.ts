import type { TranslationRevision } from "@/lib/reasoning/translation-wave";

/**
 * Published translation records whose wording the waves changed after publication. `applyTranslationWaves` skips any id
 * the edition already holds, so a changed statement or quote is ignored unless its id is listed here; the test pins this
 * list to exactly the records whose JSON differs from the pinned edition. Once an edition publishes a revision it
 * matches the edition and leaves the list: Edition 45 published the 40 reviewed wording revisions (22 claims, 18
 * defeaters; commit c4a7ab797), so only records not yet in the pinned edition remain.
 */
export const TRANSLATION_REVISIONS = [
  { kind: "defeater", id: "mhrpos-sg-os-to-ecog-excluded", reason: "Quote the TROPiCS-02 protocol eligibility line, which was checked against the source; the Lancet text could not be." },
] as const satisfies readonly TranslationRevision[];
