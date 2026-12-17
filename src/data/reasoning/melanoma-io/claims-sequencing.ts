import type { ClaimInput } from "@/lib/reasoning/argument";
import { DREAMSEQ_REGIMEN } from "./bindings";
import { MEL_ADVANCED_FIRST_BRAF } from "./situations";

/**
 * Which comes first for BRAF V600-mutant advanced melanoma: DREAMseq randomized the first regimen (nivolumab plus
 * ipilimumab, or dabrafenib plus trametinib) and gave the other at progression; SECOMBIT randomized three sequences of
 * encorafenib plus binimetinib and ipilimumab plus nivolumab without comparing them. DREAMseq's result is an
 * intention-to-treat comparison of strategies, and only about half of those who progressed received the second drug.
 */
const DREAM_PRIMARY = "Cutaneous, acral or mucosal primaries were eligible (registry NCT02224781); uveal was not.";

export const sequencingClaims: ClaimInput[] = [
  {
    id: "mel-dreamseq-io-first",
    statement: "For untreated BRAF V600-mutant metastatic melanoma, starting with nivolumab plus ipilimumab and moving to dabrafenib plus trametinib at progression gave better 2-year overall survival than the reverse order (DREAMseq 71.8%, 95% CI 62.5 to 79.1, against 51.5%, 95% CI 41.7 to 60.4; log-rank P = .010).",
    kind: "effect",
    situation: MEL_ADVANCED_FIRST_BRAF,
    outcome: { endpoint: "overall-survival" },
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["dabrafenib", "trametinib"],
    regimen: DREAMSEQ_REGIMEN,
    evidence: [
      { result: "dreamseq-os-2y", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: DREAM_PRIMARY } },
    ],
  },
  {
    id: "mel-dreamseq-crossover",
    statement: "DREAMseq's sequences were completed by a minority: of 265 patients, 73 started the second regimen (27 targeted therapy after immunotherapy, 46 immunotherapy after targeted therapy), and crossover occurred in 52% of those whose disease progressed.",
    kind: "rate",
    situation: MEL_ADVANCED_FIRST_BRAF,
    evidence: [{ result: "dreamseq-crossover", direction: "supports", inference: "rate-description", applicability: { melanomaPrimary: DREAM_PRIMARY } }],
  },
  {
    id: "mel-dreamseq-toxicity",
    statement: "Grade 3 or higher treatment-related adverse events occurred in 59.5% starting with nivolumab plus ipilimumab and 53.1% starting with dabrafenib plus trametinib in DREAMseq, a difference the authors report as not significant.",
    kind: "safety",
    situation: MEL_ADVANCED_FIRST_BRAF,
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["dabrafenib", "trametinib"],
    regimen: DREAMSEQ_REGIMEN,
    evidence: [{ result: "dreamseq-grade3-trae", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: DREAM_PRIMARY } }],
  },
  {
    id: "mel-secombit-sequences",
    statement: "In SECOMBIT, every sequence of encorafenib plus binimetinib and ipilimumab plus nivolumab met its survival endpoint against a prespecified null hypothesis for median overall survival, with 2-year overall survival of 65% with targeted therapy first, 73% with immunotherapy first and 69% with a short course of targeted therapy before immunotherapy; the trial did not compare the arms.",
    kind: "rate",
    situation: MEL_ADVANCED_FIRST_BRAF,
    evidence: [
      { result: "secombit-os-2y", direction: "supports", inference: "rate-description",
        applicability: { melanomaPrimary: "Only ocular melanoma was excluded (registry NCT02631447), so mucosal melanoma was eligible." } },
    ],
  },
  {
    id: "mel-io-first-with-encorafenib",
    statement: "Applying DREAMseq's order to encorafenib plus binimetinib, the BRAF and MEK pair most often compared in newer trials, borrows a randomized result for dabrafenib plus trametinib and is supported only by SECOMBIT's noncomparative arms.",
    kind: "translation",
    situation: MEL_ADVANCED_FIRST_BRAF,
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["encorafenib", "binimetinib"],
    premises: ["mel-dreamseq-io-first", "mel-secombit-sequences"],
    assumptions: [
      {
        id: "braf-mek-class-exchangeability",
        kind: "exposure-equivalence",
        statement: "What made immunotherapy first better in DREAMseq belongs to the order of the two drug classes rather than to dabrafenib plus trametinib specifically, so encorafenib plus binimetinib given first would perform similarly.",
        from: ["mel-dreamseq-io-first"],
        bridges: ["comparator"],
        carries: "direction-only",
        failsTo: "unknown-direction",
        warrant: ["mel-secombit-sequences"],
      },
    ],
  },
];
