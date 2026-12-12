import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { platinumPemetrexed } from "./claims";
import { AFTER_LORLATINIB, ALK, EGFR, EGFR_NON_SQUAMOUS, FIRST, HIGH, NEGATIVE, NEITHER, NON_SQUAMOUS, POSITIVE, SQUAMOUS } from "./situations";

const argument = (claim: string, summary: string) => ({ claim, summary });
const alkLimit = argument("mnsclc-alk-comparison", "A common crizotinib control cannot establish which ALK inhibitor works better.");
const egfrLimit = argument("mnsclc-egfr-comparison", "The two intensification strategies cannot be ranked by their separate survival estimates.");

// These are alternative starting strategies supported by trial evidence. A match does not establish
// regulatory eligibility, exclude other drivers or determine whether someone can tolerate the regimen.
const firstLine: DecisionOptionInput[] = [
  {
    id: "opt-mnsclc-osimertinib", label: "Osimertinib alone for EGFR exon 19 deletion or L858R",
    appliesTo: EGFR, intervention: arms.flaura.intervention,
    argumentsFor: [
      argument("mnsclc-flaura-pfs", "Longer disease control than with gefitinib or erlotinib in adenocarcinoma."),
      argument("mnsclc-flaura-os-early", "The earlier survival landmark came from the same FLAURA patients with immature follow-up."),
      argument("mnsclc-flaura-os", "Longer median survival than with the earlier inhibitors."),
      argument("mnsclc-flaura2-harm", "Fewer severe events than with added chemotherapy in non-squamous disease."),
      argument("mnsclc-mariposa-harm", "Fewer severe events than with amivantamab and lazertinib."),
    ],
    argumentsAgainst: [
      argument("mnsclc-mariposa-os", "The antibody and lazertinib improved survival against osimertinib alone."),
      argument("mnsclc-flaura2-os", "Adding platinum and pemetrexed improved survival in non-squamous disease."),
    ],
  },
  {
    id: "opt-mnsclc-flaura2", label: "Osimertinib with pemetrexed and either carboplatin or cisplatin",
    appliesTo: EGFR_NON_SQUAMOUS, intervention: arms.flaura2.intervention,
    argumentsFor: [
      argument("mnsclc-flaura2-pfs", "Adding chemotherapy delayed progression."),
      argument("mnsclc-flaura2-os", "Longer overall survival than with osimertinib alone."),
    ],
    argumentsAgainst: [
      argument("mnsclc-flaura2-harm", "The randomized comparison found more severe adverse events of any cause with chemotherapy."),
      argument("wave9h-flaura2-induction-grade3-claim", "Within the combination arm, new severe treatment-related events were most frequent during induction. This post hoc analysis compared exposure periods."),
      egfrLimit,
    ],
    uncertainties: ["mnsclc-no-egfr-head-to-head"],
  },
  {
    id: "opt-mnsclc-mariposa", label: "Amivantamab and lazertinib",
    appliesTo: EGFR, intervention: arms.mariposa.intervention,
    argumentsFor: [
      argument("mnsclc-mariposa-pfs", "Longer disease control than with osimertinib."),
      argument("mnsclc-mariposa-os", "The planned final analysis confirmed longer overall survival."),
    ],
    argumentsAgainst: [argument("mnsclc-mariposa-harm", "More severe events than with osimertinib."), egfrLimit],
    uncertainties: ["mnsclc-no-egfr-head-to-head"],
  },
  {
    id: "opt-mnsclc-alectinib", label: "Alectinib", appliesTo: ALK, intervention: arms.alex.intervention,
    argumentsFor: [
      argument("mnsclc-alex-pfs", "Longer disease control than with crizotinib."),
      argument("mnsclc-alex-harm", "Fewer severe events in the initial ALEX report."),
    ],
    argumentsAgainst: [argument("mnsclc-alex-os", "The final survival interval includes no difference."), alkLimit],
    uncertainties: ["mnsclc-no-alk-head-to-head"],
  },
  {
    id: "opt-mnsclc-lorlatinib", label: "Lorlatinib", appliesTo: ALK, intervention: arms.crown.intervention,
    argumentsFor: [argument("mnsclc-crown-pfs", "Disease control persisted in long-term follow-up against crizotinib.")],
    argumentsAgainst: [
      argument("mnsclc-crown-harm", "More grade 3 or 4 events than with crizotinib."),
      argument("mnsclc-crown-cns-safety", "CROWN also reported central nervous system side effects among people treated with lorlatinib."),
      alkLimit,
    ],
    uncertainties: ["mnsclc-no-alk-head-to-head", "mnsclc-await-crown-os"],
  },
  {
    id: "opt-mnsclc-pembrolizumab", label: "Pembrolizumab alone at PD-L1 of at least 50%",
    appliesTo: HIGH, intervention: arms.kn024.intervention,
    argumentsFor: [
      argument("mnsclc-keynote-024-pfs", "Longer disease control than with chemotherapy alone."),
      argument("mnsclc-keynote-024-os", "Five-year survival was higher with pembrolizumab despite substantial crossover to checkpoint inhibitors after chemotherapy."),
      argument("mnsclc-persee-harm", "Fewer severe treatment-related events than with the combination."),
      argument("mnsclc-persee-os", "Adding chemotherapy has an uncertain survival benefit in PERSEE."),
    ],
    argumentsAgainst: [argument("mnsclc-persee-pfs", "Adding chemotherapy prolonged time alive without progression in PERSEE.")],
  },
  {
    id: "opt-mnsclc-keynote-189", label: "Pembrolizumab with pemetrexed and either carboplatin or cisplatin",
    appliesTo: NON_SQUAMOUS, intervention: arms.kn189.intervention,
    uncertainties: ["mnsclc-await-insigna"],
    argumentsFor: [argument("mnsclc-keynote-189-os", "Longer survival than with chemotherapy alone across PD-L1 groups.")],
  },
  {
    id: "opt-mnsclc-keynote-407", label: "Pembrolizumab with carboplatin and either paclitaxel or nab-paclitaxel",
    appliesTo: SQUAMOUS, intervention: arms.kn407.intervention,
    argumentsFor: [argument("mnsclc-keynote-407-os", "Longer survival than with chemotherapy alone in squamous disease.")],
  },
  {
    id: "opt-mnsclc-227-positive", label: "Nivolumab and ipilimumab at PD-L1 of at least 1%",
    appliesTo: POSITIVE, intervention: arms.cm227.intervention,
    argumentsFor: [argument("mnsclc-checkmate-227-positive", "Survival benefit against chemotherapy in the primary survival population.")],
  },
  {
    id: "opt-mnsclc-227-negative", label: "Nivolumab and ipilimumab below 1% PD-L1, separate trial stratum",
    appliesTo: NEGATIVE, intervention: arms.cm227.intervention,
    argumentsFor: [argument("mnsclc-checkmate-227-negative", "Survival favored dual immunotherapy in a separate, non-primary analysis.")],
  },
  {
    id: "opt-mnsclc-9la", label: "Nivolumab and ipilimumab with two cycles of histology-specific platinum chemotherapy",
    appliesTo: NEITHER, intervention: arms.cm9la.intervention,
    argumentsFor: [argument("mnsclc-checkmate-9la-os", "Longer survival than four cycles of chemotherapy alone across PD-L1 groups.")],
  },
];

export const decisions: DecisionModelInput[] = [{
  id: "metastatic-nsclc-1l-decision",
  title: "Stage IV non-small-cell lung cancer at first treatment and after progression on lorlatinib",
  situation: { ...FIRST, phase: ["metastatic-first-line", "metastatic-later-line"] },
  options: [
    ...firstLine.map(option => ({ ...option, conflictsWith: firstLine.filter(o => o !== option).map(o => o.id) })),
    {
      id: "opt-mnsclc-platinum-after-lorlatinib",
      label: "Pemetrexed with a platinum drug after progression on lorlatinib",
      appliesTo: AFTER_LORLATINIB, requiresPrior: ["lorlatinib"], intervention: platinumPemetrexed,
      argumentsFor: [argument("mnsclc-platinum-after-lorlatinib",
        "The Pan-Asian adapted ESMO guideline recommends this chemotherapy combination. The recommendation gives no estimate of how much it helps after lorlatinib.")],
    },
  ],
}];
