import type { DecisionModelInput } from "@/lib/reasoning/decision";
import {
  MEL_ADVANCED_FIRST,
  MEL_ADVANCED_FIRST_BRAF,
  MEL_ADVANCED_LATER_BRAF,
  MEL_II_RESECTED,
  MEL_III_MACRO,
  MEL_III_RESECTED,
  MEL_III_RESECTED_BRAF,
} from "./situations";

/**
 * Two structured decisions. The first is treatment around surgery for resectable stage III melanoma, where the
 * neoadjuvant options apply only to nodes found clinically and adjuvant dabrafenib plus trametinib only to BRAF
 * V600-mutant disease. The second separates resected stage IIB/IIC from advanced melanoma. In DREAMseq's sequence each
 * first treatment conflicts with the others, and each second treatment requires the drugs of the opposite first one.
 */
export const decisions: DecisionModelInput[] = [
  {
    id: "melanoma-stage-iii-perioperative-decision",
    title: "Treatment around surgery for resectable stage III melanoma",
    situation: { cancer: "melanoma", clinicalStage: ["III"] },
    options: [
      {
        id: "opt-mel-neoadjuvant-ipi-nivo",
        label: "Two cycles of ipilimumab plus nivolumab before surgery, adjuvant treatment only without a major pathological response (NADINA)",
        appliesTo: MEL_III_MACRO,
        intervention: ["ipilimumab", "nivolumab"],
        argumentsFor: [
          { claim: "mel-nadina-efs", summary: "Longer event-free survival than surgery followed by adjuvant nivolumab." },
          { claim: "mel-nadina-response-adapted", summary: "Most had a major pathological response and needed no treatment after surgery." },
        ],
        argumentsAgainst: [
          { claim: "mel-nadina-toxicity", summary: "About twice the rate of serious side effects of adjuvant nivolumab." },
        ],
        uncertainties: ["mel-no-phase3-os-neoadjuvant", "mel-no-rct-nadina-vs-s1801"],
        conflictsWith: ["opt-mel-perioperative-pembrolizumab", "opt-mel-adjuvant-pembrolizumab", "opt-mel-adjuvant-nivolumab", "opt-mel-adjuvant-dabrafenib-trametinib"],
      },
      {
        id: "opt-mel-perioperative-pembrolizumab",
        label: "Pembrolizumab before and after surgery (S1801)",
        appliesTo: MEL_III_MACRO,
        intervention: ["pembrolizumab"],
        argumentsFor: [
          { claim: "mel-s1801-efs", summary: "Longer event-free survival than the same drug given only after surgery." },
          { claim: "mel-s1801-toxicity", summary: "Serious side effects no more common than with adjuvant pembrolizumab alone." },
        ],
        argumentsAgainst: [
          { claim: "mel-neoadjuvant-choice-cross-trial", summary: "Whether it matches NADINA's approach rests only on setting two different trials side by side." },
        ],
        uncertainties: ["mel-no-rct-nadina-vs-s1801", "mel-no-phase3-os-neoadjuvant"],
        conflictsWith: ["opt-mel-neoadjuvant-ipi-nivo", "opt-mel-adjuvant-pembrolizumab", "opt-mel-adjuvant-nivolumab", "opt-mel-adjuvant-dabrafenib-trametinib"],
      },
      {
        id: "opt-mel-adjuvant-pembrolizumab",
        label: "Surgery, then a year of pembrolizumab (KEYNOTE-054)",
        appliesTo: MEL_III_RESECTED,
        intervention: ["pembrolizumab"],
        argumentsFor: [
          { claim: "mel-adjuvant-pembrolizumab-rfs", summary: "Longer recurrence-free survival than placebo, holding at seven years." },
        ],
        argumentsAgainst: [
          { claim: "mel-adjuvant-pembrolizumab-toxicity", summary: "More serious side effects than placebo." },
          { claim: "mel-nadina-efs", summary: "For nodes found clinically, treatment before surgery did better than adjuvant PD-1 antibody alone in NADINA." },
        ],
        conflictsWith: ["opt-mel-neoadjuvant-ipi-nivo", "opt-mel-perioperative-pembrolizumab", "opt-mel-adjuvant-nivolumab", "opt-mel-adjuvant-dabrafenib-trametinib"],
      },
      {
        id: "opt-mel-adjuvant-nivolumab",
        label: "Surgery, then a year of nivolumab (CheckMate 238)",
        appliesTo: MEL_III_RESECTED,
        intervention: ["nivolumab"],
        argumentsFor: [
          { claim: "mel-adjuvant-nivolumab-vs-ipilimumab-rfs", summary: "Longer recurrence-free survival than adjuvant ipilimumab." },
          { claim: "mel-adjuvant-nivolumab-toxicity", summary: "Far fewer serious side effects than adjuvant ipilimumab." },
        ],
        argumentsAgainst: [
          { claim: "mel-adjuvant-nivolumab-vs-ipilimumab-os", summary: "No clear survival difference from ipilimumab at nine years." },
        ],
        conflictsWith: ["opt-mel-neoadjuvant-ipi-nivo", "opt-mel-perioperative-pembrolizumab", "opt-mel-adjuvant-pembrolizumab", "opt-mel-adjuvant-dabrafenib-trametinib"],
      },
      {
        id: "opt-mel-adjuvant-dabrafenib-trametinib",
        label: "Surgery, then a year of dabrafenib plus trametinib (BRAF V600-mutant only; COMBI-AD)",
        appliesTo: MEL_III_RESECTED_BRAF,
        intervention: ["dabrafenib", "trametinib"],
        argumentsFor: [
          { claim: "mel-adjuvant-dabrafenib-trametinib-rfs", summary: "Longer relapse-free survival than placebo." },
        ],
        argumentsAgainst: [
          { claim: "mel-adjuvant-dabrafenib-trametinib-os", summary: "The final analysis did not show longer survival." },
        ],
        uncertainties: ["mel-no-rct-adjuvant-dt-vs-pd1"],
        conflictsWith: ["opt-mel-neoadjuvant-ipi-nivo", "opt-mel-perioperative-pembrolizumab", "opt-mel-adjuvant-pembrolizumab", "opt-mel-adjuvant-nivolumab"],
      },
    ],
  },
  {
    id: "melanoma-io-decision",
    title: "Treatment after surgery for stage IIB or IIC melanoma and treatment order for advanced melanoma",
    situation: { cancer: "melanoma", clinicalStage: ["II", "III", "IV"] },
    options: [
      {
        id: "opt-mel-ii-pembrolizumab",
        label: "Pembrolizumab after surgery for stage IIB or IIC skin melanoma (KEYNOTE-716)",
        appliesTo: MEL_II_RESECTED,
        intervention: ["pembrolizumab"],
        argumentsFor: [
          { claim: "melanoma-kn716-rfs", summary: "Pembrolizumab lowered the risk of the melanoma coming back or of death compared with placebo." },
        ],
        argumentsAgainst: [
          { claim: "melanoma-kn716-safety", summary: "Severe side effects were more common and more people stopped treatment because of side effects." },
          { claim: "mel-ii-survival-limit", summary: "At the time of the guideline review, neither trial had reported whether treatment helped people live longer overall." },
        ],
        conflictsWith: ["opt-mel-ii-nivolumab"],
      },
      {
        id: "opt-mel-ii-nivolumab",
        label: "Nivolumab after surgery for stage IIB or IIC skin melanoma (CheckMate 76K)",
        appliesTo: MEL_II_RESECTED,
        intervention: ["nivolumab"],
        argumentsFor: [
          { claim: "mel-ii-nivolumab-guidance", summary: "The European Society for Medical Oncology (ESMO) reports a lower risk of the melanoma coming back or of death with nivolumab than with placebo." },
        ],
        argumentsAgainst: [
          { claim: "mel-ii-survival-limit", summary: "At the time of the guideline review, neither trial had reported whether treatment helped people live longer overall." },
        ],
        conflictsWith: ["opt-mel-ii-pembrolizumab"],
      },
      {
        id: "opt-mel-first-nivo-ipi",
        label: "Nivolumab plus ipilimumab first",
        appliesTo: MEL_ADVANCED_FIRST,
        intervention: ["ipilimumab", "nivolumab"],
        argumentsFor: [
          { claim: "mel-nivo-ipi-os-vs-ipi", summary: "Longer survival than ipilimumab, followed for ten years." },
          { claim: "mel-dreamseq-io-first", summary: "For BRAF-mutant melanoma, starting here and keeping BRAF/MEK inhibitors for later gave better 2-year survival than the reverse." },
          { claim: "mel-nivo-ipi-vs-nivo-braf-mutant", summary: "In BRAF-mutant disease the gap over nivolumab alone looked larger, descriptively." },
        ],
        argumentsAgainst: [
          { claim: "mel-nivo-ipi-vs-nivo", summary: "A survival gain over nivolumab alone has not been shown." },
          { claim: "mel-nivo-ipi-toxicity", summary: "Serious side effects in over half, far more than nivolumab alone." },
        ],
        uncertainties: ["mel-no-rct-relatlimab-vs-ipi-nivo"],
        conflictsWith: ["opt-mel-first-nivo-relatlimab", "opt-mel-first-nivolumab", "opt-mel-first-braf-mek"],
      },
      {
        id: "opt-mel-first-nivo-relatlimab",
        label: "Nivolumab plus relatlimab first",
        appliesTo: MEL_ADVANCED_FIRST,
        intervention: ["relatlimab-nivolumab"],
        argumentsFor: [
          { claim: "mel-relatlimab-pfs", summary: "Longer progression-free survival than nivolumab alone." },
          { claim: "mel-relatlimab-toxicity", summary: "Fewer serious side effects than reported for nivolumab plus ipilimumab in CheckMate 067, across trials." },
        ],
        argumentsAgainst: [
          { claim: "mel-relatlimab-os", summary: "The formal test of overall survival against nivolumab failed; later cuts are descriptive." },
          { claim: "mel-relatlimab-vs-ipi-nivo-cross-trial", summary: "Any comparison with nivolumab plus ipilimumab is across trials." },
        ],
        uncertainties: ["mel-no-rct-relatlimab-vs-ipi-nivo"],
        conflictsWith: ["opt-mel-first-nivo-ipi", "opt-mel-first-nivolumab", "opt-mel-first-braf-mek"],
      },
      {
        id: "opt-mel-first-nivolumab",
        label: "Nivolumab alone first",
        appliesTo: MEL_ADVANCED_FIRST,
        intervention: ["nivolumab"],
        argumentsFor: [
          { claim: "mel-nivo-ipi-vs-nivo", summary: "Adding ipilimumab has not been shown to lengthen survival over nivolumab alone." },
        ],
        argumentsAgainst: [
          { claim: "mel-relatlimab-pfs", summary: "Adding relatlimab delayed progression." },
          { claim: "mel-nivo-ipi-vs-nivo-braf-mutant", summary: "In BRAF-mutant disease, survival looked lower than with the combination, descriptively." },
        ],
        conflictsWith: ["opt-mel-first-nivo-ipi", "opt-mel-first-nivo-relatlimab", "opt-mel-first-braf-mek"],
      },
      {
        id: "opt-mel-first-braf-mek",
        label: "Dabrafenib plus trametinib first (BRAF V600-mutant only)",
        appliesTo: MEL_ADVANCED_FIRST_BRAF,
        intervention: ["dabrafenib", "trametinib"],
        argumentsAgainst: [
          { claim: "mel-dreamseq-io-first", summary: "Starting with dabrafenib plus trametinib gave worse 2-year survival than starting with immunotherapy." },
          { claim: "mel-dreamseq-crossover", summary: "Many never reached the second treatment, so what is kept for later may never be given." },
        ],
        argumentsFor: [
          { claim: "mel-dreamseq-toxicity", summary: "Serious side effects were about as common as with nivolumab plus ipilimumab first." },
        ],
        conflictsWith: ["opt-mel-first-nivo-ipi", "opt-mel-first-nivo-relatlimab", "opt-mel-first-nivolumab"],
      },
      {
        id: "opt-mel-second-braf-mek-after-io",
        label: "Dabrafenib plus trametinib after progression on nivolumab plus ipilimumab (DREAMseq arm C)",
        appliesTo: MEL_ADVANCED_LATER_BRAF,
        intervention: ["dabrafenib", "trametinib"],
        requiresPrior: ["ipilimumab", "nivolumab"],
        argumentsFor: [
          { claim: "mel-dreamseq-io-first", summary: "The second step of the order that did better in DREAMseq." },
        ],
        argumentsAgainst: [
          { claim: "mel-dreamseq-crossover", summary: "Few patients reached this step, so its own effect is poorly measured." },
        ],
        conflictsWith: ["opt-mel-second-io-after-braf-mek"],
      },
      {
        id: "opt-mel-second-io-after-braf-mek",
        label: "Nivolumab plus ipilimumab after progression on dabrafenib plus trametinib (DREAMseq arm D)",
        appliesTo: MEL_ADVANCED_LATER_BRAF,
        intervention: ["ipilimumab", "nivolumab"],
        requiresPrior: ["dabrafenib", "trametinib"],
        argumentsAgainst: [
          { claim: "mel-dreamseq-io-first", summary: "The order that ends here gave worse 2-year survival in DREAMseq." },
        ],
        argumentsFor: [
          { claim: "mel-secombit-sequences", summary: "In SECOMBIT every order, including targeted therapy first, met its survival end point against a null hypothesis." },
        ],
        conflictsWith: ["opt-mel-second-braf-mek-after-io"],
      },
    ],
  },
];
