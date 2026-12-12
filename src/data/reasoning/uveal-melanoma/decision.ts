import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms, enucleation, investigatorsChoice } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

const arg = (key: string, summary: string) => ({ claim: id(key), summary });

export const decisions: DecisionModelInput[] = [{
  id: "uveal-melanoma-decision", title: "Uveal melanoma: treating the eye tumour, and treatment after it has spread",
  situation: { cancer: "uveal-melanoma" },
  options: [
    {
      id: id("plaque-brachytherapy"), label: "Iodine-125 plaque brachytherapy, keeping the eye",
      appliesTo: s.localMedium, intervention: arms.coms.intervention,
      argumentsFor: [
        arg("local-choice", "An eye-keeping choice for medium-sized tumours."),
        arg("coms-5y-os", "Survival at five years matched removal of the eye."),
        arg("coms-12y-os", "Longer follow-up found a similar number of deaths."),
      ],
      argumentsAgainst: [arg("coms-vision", "Many treated eyes lost a lot of vision.")],
    },
    {
      id: id("enucleation"), label: "Removal of the eye (enucleation)",
      appliesTo: s.localMedium, intervention: [enucleation],
      argumentsFor: [
        arg("coms-5y-os", "Survival at five years matched the radiation plaque."),
        arg("coms-12y-os", "Longer follow-up found a similar number of deaths."),
      ],
    },
    {
      id: id("tebentafusp"), label: "First-line tebentafusp for HLA-A*02:01-positive spread disease",
      appliesTo: s.a02FirstLine, intervention: arms.teb.intervention,
      argumentsFor: [
        arg("202-os", "Longer overall survival than investigator's choice, sustained with long follow-up."),
        arg("202-pfs", "A modest delay in progression or death."),
      ],
      argumentsAgainst: [arg("202-safety", "Rash, fever and low blood pressure are common, especially with the first doses.")],
    },
    {
      id: id("investigators-choice"), label: "Investigator's choice of pembrolizumab, ipilimumab or dacarbazine, one of them alone",
      appliesTo: s.a02FirstLine, intervention: [investigatorsChoice],
      coAdministered: [["pembrolizumab"], ["ipilimumab"], ["dacarbazine"]],
      argumentsAgainst: [arg("202-os", "Fewer people lived as long as with tebentafusp.")],
    },
    {
      id: id("tebentafusp-later"), label: "Tebentafusp for HLA-A*02:01-positive disease treated before",
      appliesTo: s.a02Later, intervention: ["tebentafusp"],
      argumentsFor: [arg("later-tebentafusp", "Carried over from the trial in untreated people.")],
      argumentsAgainst: [arg("202-safety", "Rash, fever and low blood pressure are common, especially with the first doses.")],
    },
    {
      id: id("isolated-perfusion"), label: "Isolated hepatic perfusion with melphalan for spread confined to the liver",
      appliesTo: s.liverOnlyFirst, intervention: arms.scandium.intervention,
      argumentsFor: [
        arg("scandium-orr", "Tumours shrank much more often than with the alternatives."),
        arg("scandium-pfs", "Progression or death came later."),
      ],
      argumentsAgainst: [
        arg("scandium-os", "The trial did not show that it extends life."),
        arg("scandium-safety", "It is an operation with serious risks, including death."),
      ],
    },
    {
      id: id("perfusion-ipilimumab-nivolumab"), label: "Percutaneous hepatic perfusion with melphalan plus ipilimumab and nivolumab",
      appliesTo: s.liverMainlyFirst, intervention: arms.chopin.intervention,
      argumentsFor: [arg("chopin-pfs", "Progression or death came later than with perfusion alone in one small randomised trial.")],
      argumentsAgainst: [arg("chopin-safety", "Severe side effects were about twice as common. One person died from treatment-related triple M syndrome.")],
    },
    {
      id: id("perfusion-alone"), label: "Percutaneous hepatic perfusion with melphalan alone as first treatment",
      appliesTo: s.liverMainlyFirst, intervention: arms.chopin.comparator,
      argumentsFor: [arg("chopin-safety", "Fewer severe side effects than with the two immune medicines added.")],
      argumentsAgainst: [arg("chopin-pfs", "Progression or death came sooner than with the combination.")],
    },
    {
      id: id("perfusion-after-treatment"), label: "Percutaneous hepatic perfusion with melphalan after earlier treatment",
      appliesTo: s.perfusionLater, intervention: arms.focus.intervention,
      argumentsFor: [arg("focus-orr", "Some tumours shrank in a study without a comparison group.")],
      argumentsAgainst: [arg("focus-safety", "Low blood counts can be serious.")],
    },
    {
      id: id("nivolumab-ipilimumab"), label: "Nivolumab and ipilimumab when tebentafusp is not suitable by HLA type",
      appliesTo: s.checkpointFirstA02Negative, intervention: arms.gem.intervention,
      argumentsFor: [arg("gem-os", "Some people lived a year or more in a study without a comparison group.")],
      argumentsAgainst: [
        arg("gem-pfs", "For half of people the cancer grew, or they died, within a few months."),
        arg("nivo-ipi-safety", "Severe immune side effects are common."),
      ],
    },
  ],
}];
