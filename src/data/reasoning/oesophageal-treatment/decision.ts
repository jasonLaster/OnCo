import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { adeno, escc, highAdeno, oesophageal, positiveSq, residual, squamous, stained, tap } from "./situations";

const reason = (id: string, summary: string) => ({ claim: "oes-" + id, summary });
const immune = (s: Situation): Situation => ({ ...s, checkpointEligibility: ["eligible"] });
const firstLine = ["oes-pembro", "oes-nivo-chemo", "oes-dual", "oes-tisle", "oes-chemo"];
const alternatives = (id: string) => firstLine.filter(other => other !== id);

// The preoperative options compare the regimens as randomised in ESOPEC.
// Nivolumab is a separate decision once the pathology is known.
const options: DecisionOptionInput[] = [
  {
    id: "oes-flot", label: "FLOT chemotherapy before and after surgery for locally advanced adenocarcinoma",
    appliesTo: adeno, intervention: arms.eso.intervention,
    argumentsFor: [reason("eso-os", "People lived longer than with chemotherapy and radiation before surgery."),
      reason("eso-pfs", "Cancer progression or death occurred later.")],
    argumentsAgainst: [reason("eso-ae", "Severe side effects were more frequent among those starting treatment."),
      reason("neo-os", "An earlier trial mostly used a different chemotherapy regimen and left the comparison uncertain.")],
    uncertainties: ["oes-no-sequence"], conflictsWith: ["oes-cross-ad"],
  },
  {
    id: "oes-cross-ad", label: "Chemotherapy and radiation before surgery for adenocarcinoma, then review the pathology",
    appliesTo: adeno, intervention: arms.cross.intervention,
    argumentsFor: [reason("cross-ad", "Survival improved compared with surgery alone.")],
    argumentsAgainst: [reason("eso-os", "The direct comparison favoured FLOT for survival."), reason("cross-ae", "Chemoradiation can cause severe blood toxicity.")],
    uncertainties: ["oes-no-sequence"], conflictsWith: ["oes-flot"],
  },
  {
    id: "oes-cross-sq", label: "Chemotherapy and radiation before surgery for squamous cancer, then review the pathology",
    appliesTo: squamous, intervention: arms.cross.intervention,
    argumentsFor: [reason("cross-sq", "The squamous group lived longer than with surgery alone."),
      reason("cross-os", "The survival difference persisted at ten years across tumour types.")],
    argumentsAgainst: [reason("cross-ae", "Chemoradiation can cause severe blood toxicity.")],
  },
  {
    id: "oes-adjuvant", label: "Nivolumab after chemoradiation and surgery if cancer remains in the specimen and margins are clear",
    appliesTo: immune(residual), intervention: arms.adj.intervention,
    argumentsFor: [reason("adj-dfs", "Nivolumab delayed recurrence or death. Whether it extended life remains uncertain."),
      reason("us-label-nivolumab-adjuvant", "The US label covers this setting."), reason("eu-label-nivolumab-adjuvant", "The EU authorisation covers this setting."),
      reason("nice-ta746", "NICE recommends it in this setting on the commercial arrangement.")],
    argumentsAgainst: [reason("adj-ae", "More people had severe side effects."), reason("adj-stop", "More people stopped because of side effects.")],
  },
  {
    id: "oes-pembro", label: "Pembrolizumab with cisplatin and fluorouracil",
    appliesTo: immune(positiveSq), intervention: arms.key.intervention,
    argumentsFor: [reason("key-positive-os", "Survival favoured adding pembrolizumab in squamous cancer with a positive combined score."),
      reason("key-sq-high-os", "The higher score group retained a survival advantage."), reason("key-sq-pfs", "Progression or death occurred later in the squamous group."),
      reason("key-sq-os", "Survival improved in the squamous group as a whole at the initial analysis."),
      reason("key-os", "Across tumour types, five-year survival was higher with pembrolizumab."),
      reason("key-high-os", "Across tumour types, survival favoured pembrolizumab with a combined score of ten or more."),
      reason("us-label-pembrolizumab", "The US label covers a combined positive score of one or more.")],
    argumentsAgainst: [reason("key-ae", "Severe side effects were common across tumour types."), reason("key-stop", "More people stopped treatment because of side effects."),
      reason("key-low-os", "With a combined score below one, the survival effect was uncertain, so the option does not apply there."),
      reason("eu-label-pembrolizumab", "The EU authorisation covers only a combined score of ten or more, so a score of one to nine falls outside it."),
      reason("nice-ta737", "NICE recommends it only with a combined score of ten or more.")],
    conflictsWith: alternatives("oes-pembro"), uncertainties: ["oes-no-pembro-vs-dual"],
  },
  {
    id: "oes-pembro-adeno", label: "Pembrolizumab with cisplatin and fluorouracil for advanced adenocarcinoma with a combined score of ten or more",
    appliesTo: immune(highAdeno), intervention: arms.key.intervention,
    argumentsFor: [reason("key-high-os", "Across tumour types, survival favoured adding pembrolizumab with a combined score of ten or more."),
      reason("key-os", "The survival advantage in the full trial also included people with squamous cancer."),
      reason("key-high-pfs", "Progression or death occurred later across tumour types with a combined score of ten or more."),
      reason("us-label-pembrolizumab", "The US label covers this group."), reason("eu-label-pembrolizumab", "The EU authorisation covers this group."),
      reason("nice-ta737", "NICE recommends it in this group on the commercial arrangement.")],
    argumentsAgainst: [reason("key-sq-os", "The initial squamous cancer survival result cannot tell us the benefit in adenocarcinoma alone."),
      reason("key-positive-os", "The positive-score squamous subgroup also excludes adenocarcinoma."),
      reason("key-sq-high-os", "Even at the same high score, the squamous survival estimate applies to a different tumour type."),
      reason("key-ae", "Severe side effects were common across tumour types."), reason("key-stop", "More people stopped treatment because of side effects.")],
  },
  {
    id: "oes-nivo-chemo", label: "Nivolumab with cisplatin and fluorouracil",
    appliesTo: immune(stained), intervention: arms.nc.intervention,
    argumentsFor: [reason("nc-pos", "People with positive tumour-cell staining lived longer than with chemotherapy alone."),
      reason("nc-pfs", "The combination also delayed progression or death."), reason("nc-all", "Survival improved in the overall trial population."),
      reason("us-label-nivolumab-chemo", "The US label covers this regimen with tumour PD-L1 of one or more."),
      reason("eu-label-nivolumab-chemo", "The EU authorisation covers it with tumour cell PD-L1 of one percent or more.")],
    argumentsAgainst: [reason("nc-ae", "More people had severe treatment-related events."), reason("nc-stop", "More stopped a drug because of side effects."),
      reason("nice-ta865", "NICE recommends it only when pembrolizumab with chemotherapy is not suitable.")],
    conflictsWith: alternatives("oes-nivo-chemo"),
  },
  {
    id: "oes-dual", label: "Nivolumab and ipilimumab without chemotherapy",
    appliesTo: immune(stained), intervention: arms.ni.intervention,
    argumentsFor: [reason("ni-pos", "People with positive tumour-cell staining lived longer than with chemotherapy."),
      reason("ni-all", "The survival advantage persisted in the overall trial population."),
      reason("us-label-nivolumab-ipilimumab", "The US label covers this regimen with tumour PD-L1 of one or more."),
      reason("eu-label-nivolumab-ipilimumab", "The EU authorisation covers it with tumour cell PD-L1 of one percent or more.")],
    argumentsAgainst: [reason("ni-pfs", "The trial found no clear delay in progression or death."), reason("ni-ae", "Severe side effects still occurred without chemotherapy.")],
    conflictsWith: alternatives("oes-dual"), uncertainties: ["oes-no-pembro-vs-dual"],
  },
  {
    id: "oes-tisle", label: "Tislelizumab with a platinum-based chemotherapy combination",
    appliesTo: immune(tap), intervention: arms.rat.intervention,
    // RATIONALE-306 (NCT03783442, ClinicalTrials.gov arms, read 2026-12-12): "a platinum agent (cisplatin ... or
    // oxaliplatin ...) combined with a fluoropyrimidine (fluorouracil ... or capecitabine ...) or paclitaxel".
    coAdministered: [
      ["cisplatin", "fluorouracil"], ["cisplatin", "capecitabine"], ["cisplatin", "paclitaxel"],
      ["oxaliplatin", "fluorouracil"], ["oxaliplatin", "capecitabine"], ["oxaliplatin", "paclitaxel"],
    ],
    argumentsFor: [reason("rat-tap-os", "A later analysis found longer survival in the group with tumour area positivity of at least five percent."),
      reason("rat-os", "Adding tislelizumab prolonged survival across the trial."),
      reason("rat-pfs", "The extended analysis also found a delay in progression or death."),
      reason("us-label-tislelizumab", "The US label covers it with tumour PD-L1 of one or more."),
      reason("eu-label-tislelizumab", "The EU authorisation covers it only with a tumour area positivity score of five percent or more.")],
    argumentsAgainst: [reason("rat-tap-ae", "Severe side effects were common in both groups."), reason("rat-stop", "More people stopped tislelizumab than placebo.")],
    conflictsWith: alternatives("oes-tisle"),
  },
  {
    id: "oes-chemo", label: "Cisplatin and fluorouracil without immunotherapy",
    appliesTo: escc, intervention: arms.nc.comparator,
    argumentsFor: [reason("nc-ae", "Fewer severe treatment-related events occurred than with nivolumab plus chemotherapy."),
      reason("key-low-os", "The benefit of adding pembrolizumab was uncertain with a combined score below one.")],
    argumentsAgainst: [reason("nc-all", "Survival was shorter than with nivolumab and chemotherapy in the trial overall."),
      reason("ni-all", "Survival also favoured the two immunotherapy drugs in the trial overall."), reason("key-sq-os", "Adding pembrolizumab improved survival in the squamous group.")],
    conflictsWith: alternatives("oes-chemo"),
  },
];

export const decisions: DecisionModelInput[] = [{
  id: "oesophageal-treatment-decision", situation: oesophageal, options,
  title: "Treatment around surgery for locally advanced oesophageal or junction cancer and first treatment for advanced squamous oesophageal cancer",
}];
