import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { alk, five, laura, low, nice, planning, sequential, stage } from "./situations";

const reason = (claim: string, summary: string) => ({ claim, summary });
const lung = reason("siii-pacific-symptomatic", "Symptomatic lung inflammation occurred in both groups.");
const sequentialGap = "siii-sequential-gap";

export const decisions: DecisionModelInput[] = [{
  id: "nsclc-stage3-decision", title: "Definitive chemoradiotherapy and consolidation in stage III non-small-cell lung cancer",
  situation: stage,
  options: [
    // A staging visit can trigger a review before operability, treatment and response
    // are known. Neither review administers a drug or counts as prior exposure.
    {
      id: "siii-review-pathway", label: "Review suitability for durvalumab after definitive chemoradiotherapy",
      appliesTo: stage, intervention: [{ kind: "strategy", id: "review-definitive-treatment-pathway" }],
      argumentsFor: [reason("wave9h-pacific-os-hr-claim", "Check operability, concurrent treatment and absence of progression before applying the survival result.")],
      argumentsAgainst: [reason("siii-egfr-os", "Check molecular results before extrapolating the overall benefit.")],
    },
    {
      id: "siii-review-egfr", label: "Confirm the EGFR variant and review osimertinib after definitive chemoradiotherapy",
      appliesTo: { ...stage, driverAlteration: ["egfr-sensitizing"] }, intervention: [{ kind: "strategy", id: "review-laura-criteria" }],
      argumentsFor: [reason("wave9h-laura-pfs-hr-claim", "Check the exact variant, unresectability and absence of progression after treatment.")],
      argumentsAgainst: [reason("wave9h-laura-os-hr-claim", "The interim survival result remains uncertain.")],
    },
    {
      id: "siii-pacific", label: "Durvalumab after concurrent platinum chemoradiotherapy within the NICE indication",
      appliesTo: nice, intervention: arms.pacific.intervention, conflictsWith: ["siii-gem"],
      argumentsFor: [reason("wave9h-pacific-os-hr-claim", "Survival improved versus placebo in the overall trial."),
        reason("wave9h-pacific-pfs-hr-claim", "Progression or death occurred later."),
        reason("nsclc-ng122-durvalumab-after-chemoradiotherapy", "NICE requires tumour staining at or above its threshold.")],
      argumentsAgainst: [lung,
        reason("siii-egfr-os", "The small EGFR-mutant subgroup had no clear survival benefit. Check the driver result before applying the overall finding."),
        reason("siii-low-os", "Below the NICE tumour staining threshold, the survival benefit was uncertain.")],
    },
    {
      id: "siii-low", label: "Durvalumab after concurrent chemoradiotherapy below the European tumour staining threshold",
      appliesTo: { ...low, driverAlteration: ["no-egfr-alk"] }, intervention: arms.pacific.intervention, conflictsWith: ["siii-gem"],
      argumentsFor: [reason("siii-us-practice", "A guideline records United States approval after concurrent chemoradiotherapy with no tumour staining threshold.")],
      argumentsAgainst: [reason("siii-low-os", "Outside the European indication. The subgroup estimate leaves benefit uncertain."),
        reason("siii-low-pfs", "The exploratory interval also includes no effect on progression."), lung],
    },
    {
      id: "siii-laura", label: "Osimertinib after definitive platinum chemoradiotherapy for a qualifying EGFR mutation",
      appliesTo: laura, intervention: [{ kind: "drug", id: "osimertinib", qualifier: "consolidation-after-chemoradiotherapy" }],
      argumentsFor: [reason("wave9h-laura-pfs-hr-claim", "Longer time without progression than with placebo.")],
      argumentsAgainst: [reason("wave9h-laura-os-hr-claim", "The interim analysis could not establish longer survival."),
        reason("wave9h-laura-grade3-claim", "Severe adverse events and radiation pneumonitis were more frequent.")],
    },
    {
      id: "siii-early", label: "Start durvalumab with concurrent chemoradiotherapy and continue afterwards",
      appliesTo: planning, intervention: arms.early.intervention,
      // PACIFIC-2 (NCT03519971, ClinicalTrials.gov arms, read 2026-12-12): "1 of the following platinum-based standard of
      // care chemotherapy options, based on Investigator discretion ...: cisplatin/etoposide, carboplatin/paclitaxel,
      // pemetrexed/cisplatin, pemetrexed/carboplatin".
      coAdministered: [["cisplatin", "etoposide"], ["carboplatin", "paclitaxel"], ["pemetrexed", "cisplatin"], ["pemetrexed", "carboplatin"]],
      argumentsAgainst: [reason("siii-early-pfs", "No significant improvement in progression-free survival over placebo."),
        reason("siii-early-os", "No demonstrated survival advantage."), reason("siii-early-stop", "More people stopped treatment because of adverse events."),
        reason("siii-early-severe", "Fatal events occurred in both arms.")],
    },
    {
      id: "siii-standard", label: "Standard-dose thoracic radiation with carboplatin and paclitaxel",
      appliesTo: planning, intervention: arms.dose.comparator, conflictsWith: ["siii-high"],
      argumentsFor: [reason("siii-dose-os", "Survival was longer with the standard dose.")],
    },
    {
      id: "siii-high", label: "Escalated thoracic radiation dose with carboplatin and paclitaxel",
      appliesTo: planning, intervention: arms.dose.intervention, conflictsWith: ["siii-standard"],
      argumentsAgainst: [reason("siii-dose-os", "Survival was shorter with the higher dose.")],
    },
    {
      id: "siii-sequential", label: "Durvalumab after sequential chemoradiotherapy",
      appliesTo: sequential, intervention: arms.five.intervention, conflictsWith: ["siii-gem"], uncertainties: [sequentialGap],
      argumentsFor: [reason("siii-five-pfs", "Progression-free survival improved in the combined population.")],
      argumentsAgainst: [reason("siii-five-sequential", "The sequential subgroup alone was inconclusive."),
        reason("siii-five-os", "Overall survival was immature."), reason("siii-five-severe", "Severe events occurred on both arms.")],
    },
    {
      id: "siii-gem", label: "Sugemalimab after concurrent or sequential chemoradiotherapy in the Chinese trial",
      appliesTo: five, intervention: arms.gem.intervention, conflictsWith: ["siii-sequential", "siii-pacific", "siii-low"],
      argumentsFor: [reason("siii-gem-pfs", "Longer time without progression across both schedules combined.")],
      argumentsAgainst: [reason("siii-gem-severe", "Severe treatment-related events were more frequent.")],
    },
    {
      id: "siii-alk", label: "Investigational alectinib consolidation for ALK-rearranged disease",
      appliesTo: alk, intervention: ["alectinib"], uncertainties: ["siii-alk-gap"],
      argumentsFor: [reason("siii-alk-tki-rwpfs", "A retrospective comparison found longer time without progression with ALK inhibitor tablets, mostly alectinib, than with durvalumab. No randomised trial has reported.")],
      argumentsAgainst: [reason("siii-alk-tki-toxicity", "Severe treatment-related side effects were more often reported than with durvalumab in the same small study.")],
    },
  ],
}];
