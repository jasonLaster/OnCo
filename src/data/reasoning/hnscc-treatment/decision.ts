import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { cps1, first, hn, hpv, perioperativeCps1, refractory } from "./situations";

const reason = (claim: string, summary: string) => ({ claim: "hn-" + claim, summary });
// A trial match here shows which evidence applies to a person's situation. It does not determine approval or suitability.
export const decisions: DecisionModelInput[] = [{
  id: "hnscc-treatment-decision",
  title: "Immunotherapy, chemotherapy and cetuximab in head and neck squamous cell carcinoma",
  situation: hn,
  options: [
    {
      id: "hn-pembrolizumab-alone", label: "First-line pembrolizumab alone when the PD-L1 combined positive score is 1 or more",
      appliesTo: cps1, intervention: arms.mono.intervention,
      argumentsFor: [
        reason("k048-mono-cps20", "Longer survival than cetuximab with chemotherapy when the score was 20 or more."),
        reason("k048-mono-cps1", "With a score of 1 or more, the survival advantage over cetuximab with chemotherapy appeared at the second interim analysis and persisted at five years."),
        reason("k048-safety", "Fewer severe adverse events of any cause than either chemotherapy regimen."),
        reason("us-label-first-line", "The US label allows it when the score is 1 or more."),
        reason("eu-label-first-line", "The EU authorisation allows it only when the score is 1 or more."),
        reason("nice-ta661", "NICE recommends it as a single agent when the score is 1 or more."),
      ],
      argumentsAgainst: [
        reason("k048-mono-pfs", "Progression-free survival did not improve."),
        reason("k048-mono-cps119", "The post hoc analysis at scores of 1 to 19 did not show a clear survival difference."),
        reason("k048-mono-cps0", "Below a score of 1, survival was not better, and the option does not apply there."),
      ],
      uncertainties: ["hn-no-mono-vs-combo"], conflictsWith: ["hn-pembrolizumab-chemotherapy", "hn-cetuximab-chemotherapy"],
    },
    {
      id: "hn-pembrolizumab-chemotherapy", label: "First-line pembrolizumab with platinum and fluorouracil",
      appliesTo: first, intervention: arms.combo.intervention,
      argumentsFor: [
        reason("k048-combo-total", "Longer survival than cetuximab with chemotherapy in all participants."),
        reason("k048-combo-cps20", "Longer survival when the score was 20 or more."),
        reason("k048-combo-cps1", "Longer survival when the score was 1 or more."),
        reason("k048-combo-cps119", "The post hoc analysis at scores of 1 to 19 also favoured the combination."),
      ],
      argumentsAgainst: [
        reason("k048-safety", "Most participants had a severe adverse event of any cause, as with the cetuximab regimen."),
        reason("k048-combo-pfs", "Progression-free survival did not improve."),
        reason("k048-combo-cps0", "Below a score of 1, the survival comparison was uncertain."),
        reason("eu-label-first-line", "The EU authorisation limits the combination to a score of 1 or more. The US label sets no score."),
        reason("nice-ta661", "NICE recommends pembrolizumab only as a single agent, so its recommendation does not cover this combination."),
      ],
      uncertainties: ["hn-no-mono-vs-combo"], conflictsWith: ["hn-pembrolizumab-alone", "hn-cetuximab-chemotherapy"],
    },
    {
      id: "hn-cetuximab-chemotherapy", label: "First-line cetuximab with platinum and fluorouracil",
      appliesTo: first, intervention: arms.extreme.intervention,
      argumentsFor: [reason("extreme-os", "Longer survival than platinum and fluorouracil alone.")],
      argumentsAgainst: [
        reason("extreme-sepsis", "More sepsis than chemotherapy alone."),
        reason("k048-combo-total", "Survival was shorter than with pembrolizumab and chemotherapy in KEYNOTE-048."),
        reason("k048-mono-cps1", "Survival was shorter than with pembrolizumab alone when the score was 1 or more."),
      ],
      conflictsWith: ["hn-pembrolizumab-alone", "hn-pembrolizumab-chemotherapy"],
    },
    {
      id: "hn-nivolumab-after-platinum", label: "Nivolumab after progression within six months of platinum",
      appliesTo: refractory, intervention: arms.nivolumab.intervention,
      argumentsFor: [
        reason("cm141-os", "Longer survival than methotrexate, docetaxel or cetuximab."),
        reason("cm141-pdl1-pos", "Benefit was clearer with tumour PD-L1 expression of 1% or more."),
        reason("cm141-safety", "Fewer severe treatment-related events than investigator's choice."),
      ],
      argumentsAgainst: [
        reason("cm141-pfs", "Progression-free survival did not clearly improve."),
        reason("cm141-pdl1-neg", "Benefit was uncertain when tumour PD-L1 expression was below 1%."),
      ],
      uncertainties: ["hn-no-nivo-vs-pembro"], conflictsWith: ["hn-pembrolizumab-after-platinum"],
    },
    {
      id: "hn-pembrolizumab-after-platinum", label: "Pembrolizumab after progression on platinum",
      appliesTo: refractory, intervention: arms.k040.intervention,
      // The survival claim is cited once, for the option. The close upper confidence limit is recorded as a defeater on
      // that claim (hn-k040-nominal), so it is not also argued against here from the same estimate.
      argumentsFor: [
        reason("k040-os", "Longer median survival than methotrexate, docetaxel or cetuximab, with an upper confidence limit close to no effect."),
        reason("k040-safety", "Fewer severe treatment-related events than standard single-agent treatment."),
      ],
      uncertainties: ["hn-no-nivo-vs-pembro"], conflictsWith: ["hn-nivolumab-after-platinum"],
    },
    {
      id: "hn-radiotherapy-cisplatin", label: "Radiotherapy with cisplatin for HPV-positive oropharyngeal cancer",
      appliesTo: hpv, intervention: arms.cetuximabRt.comparator,
      argumentsFor: [
        reason("rtog-os", "Cetuximab was not non-inferior to cisplatin for survival."),
        reason("rtog-pfs", "Progression-free survival was higher than with cetuximab."),
        reason("rtog-lrf", "Locoregional failure was lower than with cetuximab."),
        reason("escalate-os", "Survival was higher than with cetuximab in low-risk disease."),
      ],
      argumentsAgainst: [reason("rtog-toxicity", "Moderate to severe toxicity was numerically higher than with cetuximab, without a significant difference.")],
      conflictsWith: ["hn-radiotherapy-cetuximab"],
    },
    {
      id: "hn-radiotherapy-cetuximab", label: "Radiotherapy with cetuximab in place of cisplatin for HPV-positive oropharyngeal cancer",
      appliesTo: hpv, intervention: arms.cetuximabRt.intervention,
      argumentsFor: [reason("escalate-toxicity", "Overall severe toxicity did not differ, so the trade for less toxicity was not realised.")],
      argumentsAgainst: [
        reason("rtog-os", "The survival comparison did not meet the non-inferiority criterion."),
        reason("rtog-pfs", "Progression-free survival was lower."),
        reason("rtog-lrf", "Locoregional failure was higher."),
        reason("escalate-os", "Survival was lower in low-risk disease."),
      ],
      conflictsWith: ["hn-radiotherapy-cisplatin"],
    },
    {
      id: "hn-perioperative-pembrolizumab", label: "Pembrolizumab before and after surgery for resectable locally advanced disease",
      appliesTo: perioperativeCps1, intervention: arms.perioperative.intervention,
      argumentsFor: [
        reason("k689-cps10", "Longer event-free survival when the score was 10 or more."),
        reason("k689-cps1", "Longer event-free survival when the score was 1 or more."),
        reason("k689-total", "Longer event-free survival across all participants, a group that includes people with a score below 1."),
        reason("fda-perioperative-cps1", "The US approval covers only tumours with a score of 1 or more."),
        reason("eu-label-perioperative", "The EU authorisation also requires a score of 1 or more."),
      ],
      argumentsAgainst: [
        reason("k689-safety", "Severe treatment-related events occurred in both groups."),
        reason("k689-immune", "Severe potentially immune-mediated events occurred with pembrolizumab."),
      ],
      uncertainties: ["hn-no-perioperative-os"],
    },
  ],
}];
