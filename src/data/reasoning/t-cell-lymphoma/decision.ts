import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms, chop } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

const arg = (key: string, summary: string) => ({ claim: id(key), summary });

export const decisions: DecisionModelInput[] = [{
  id: "t-cell-lymphoma-decision", title: "Systemic peripheral and cutaneous T-cell lymphomas",
  situation: { cancer: s.ptcl },
  options: [
    {
      id: id("bv-chp"), label: "Brentuximab vedotin with CHP for untreated CD30-positive peripheral T-cell lymphoma",
      appliesTo: s.echelon, intervention: arms.echelon.intervention,
      argumentsFor: [
        arg("echelon-pfs", "Brentuximab vedotin with CHP delayed progression or death."),
        arg("echelon-os", "More people were alive at five years in the exploratory follow-up."),
      ],
    },
    {
      id: id("chop"), label: "CHOP in the first-line CD30-positive comparison",
      appliesTo: s.echelon, intervention: chop,
      argumentsAgainst: [arg("echelon-pfs", "Progression or death came sooner."), arg("echelon-os", "Fewer people were alive at five years.")],
    },
    {
      id: id("ro-chop"), label: "Adding romidepsin to first-line CHOP",
      appliesTo: s.ro, intervention: arms.ro.intervention,
      argumentsAgainst: [arg("ro-pfs", "No clear delay in progression or death."), arg("ro-platelets", "More people had very low platelets.")],
    },
    {
      id: id("act"), label: "Adding alemtuzumab to first-line CHOP at ages 61 to 80",
      appliesTo: s.act, intervention: arms.act.intervention,
      argumentsAgainst: [arg("act-efs", "No clear gain in time free of events."), arg("act-os", "No clear survival advantage."),
        arg("act-infection", "Severe infections were more common.")],
    },
    {
      id: id("nlg"), label: "CHOEP through age 60 or CHOP at ages 61 to 67, then autologous transplant for responders",
      appliesTo: s.nlg, intervention: arms.nlg.intervention, coAdministered: [[...chop, "etoposide"], chop],
      argumentsFor: [arg("nlg-os", "About half were alive after five years in a study without a comparison group.")],
    },
    {
      id: id("allo"), label: "Donor stem cells for first consolidation",
      appliesTo: s.aatt, intervention: arms.aatt.intervention,
      argumentsAgainst: [arg("aatt-os", "No clear advantage at seven years."), arg("aatt-harm", "More deaths without relapse among donor transplant recipients.")],
    },
    {
      id: id("auto"), label: "Own stem cells for first consolidation",
      appliesTo: s.aatt, intervention: arms.aatt.comparator,
      argumentsFor: [arg("aatt-os", "The donor transplant group fared no better at seven years.")],
    },
    {
      id: id("alisertib"), label: "Alisertib after prior treatment for peripheral T-cell lymphoma",
      appliesTo: s.lumiere, intervention: arms.lumiere.intervention,
      argumentsAgainst: [arg("lumiere-pfs", "No clear delay in progression or death."), arg("lumiere-orr", "Response was no more frequent than with investigator's choice.")],
    },
    {
      id: id("azacitidine"), label: "Oral azacitidine for relapsed or refractory follicular helper T-cell lymphoma",
      appliesTo: s.oracle, intervention: arms.oracle.intervention,
      argumentsAgainst: [arg("oracle-pfs", "The trial missed its primary endpoint despite a numerical difference.")],
    },
    {
      id: id("pralatrexate"), label: "Pralatrexate alone after prior treatment",
      appliesTo: s.relapse, intervention: arms.propel.intervention,
      argumentsFor: [arg("propel-orr", "Some people responded in a study without a comparison group.")],
    },
    {
      id: id("romidepsin"), label: "Romidepsin alone in the historical study of previously treated peripheral T-cell lymphoma",
      appliesTo: s.relapse, intervention: arms.romidepsin.intervention,
      argumentsFor: [arg("romidepsin-orr", "A quarter responded in a study without a comparison group.")],
    },
    {
      id: id("belinostat"), label: "Belinostat alone after prior treatment",
      appliesTo: s.relapse, intervention: arms.belief.intervention,
      argumentsFor: [arg("belief-orr", "About a quarter responded in a study without a comparison group.")],
    },
    {
      id: id("bv-skin"), label: "Brentuximab vedotin alone for previously treated CD30-positive skin lymphoma",
      appliesTo: s.alcanzaBranches, intervention: arms.alcanza.intervention,
      argumentsFor: [arg("alcanza-orr4", "More people had a response lasting at least four months.")],
      argumentsAgainst: [arg("alcanza-neuropathy", "Nerve damage was more common.")],
    },
    {
      id: id("skin-choice"), label: "Methotrexate or bexarotene in the CD30-positive skin lymphoma comparison",
      appliesTo: s.alcanzaBranches, intervention: arms.alcanza.comparator, coAdministered: [["methotrexate"], ["bexarotene"]],
      argumentsFor: [arg("alcanza-neuropathy", "Nerve damage was less common.")],
      argumentsAgainst: [arg("alcanza-orr4", "Fewer people had a response lasting at least four months.")],
    },
    {
      id: id("mogamulizumab"), label: "Mogamulizumab for previously treated mycosis fungoides or Sézary syndrome",
      appliesTo: s.mfOrSezary(s.mavoric), intervention: arms.mavoric.intervention,
      argumentsFor: [arg("mavoric-pfs", "Investigators found a longer time to progression or death.")],
    },
    {
      id: id("vorinostat-control"), label: "Vorinostat in the comparison with mogamulizumab",
      appliesTo: s.mfOrSezary(s.mavoric), intervention: arms.mavoric.comparator,
      argumentsAgainst: [arg("mavoric-pfs", "Progression or death came sooner than with mogamulizumab.")],
    },
    {
      id: id("vorinostat"), label: "Vorinostat in the skin response study after at least two systemic treatments",
      appliesTo: s.mfOrSezary(s.vorinostat), intervention: arms.vorinostat.intervention,
      argumentsFor: [arg("vorinostat-orr", "Some people had a skin response in a study without a comparison group.")],
    },
  ],
}];
