import type { TranslationRevision } from "@/lib/reasoning/translation-wave";

/**
 * Published translation records whose wording the waves changed after publication. `applyTranslationWaves` skips any id
 * the edition already holds, so a changed statement or quote is ignored unless its id is listed here; the test pins this
 * list to exactly the records whose JSON differs from the pinned edition. Once an edition publishes a revision it
 * matches the edition and leaves the list, so the list is empty when nothing is pending. Edition 45 published 40
 * reviewed wording revisions (22 claims, 18 defeaters; commit c4a7ab797); Edition 48 published the TROPiCS-02
 * protocol quote on mhrpos-sg-os-to-ecog-excluded (commit 94a487a08).
 */
export const TRANSLATION_REVISIONS: readonly TranslationRevision[] = [
  { kind: "claim", id: "ovrec-bevacizumab-platinum-vs-rucaparib-indirect", reason: "State ARIEL4's control as weekly paclitaxel or platinum-based chemotherapy by platinum status, not gemcitabine and carboplatin (PMID 39914419)." },
];
