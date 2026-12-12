import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { antibodyGap, curativeGap } from "./claims-absence";
import { npcId } from "./cohorts";
import * as s from "./situations";

export const npcDecisionId = "nasopharyngeal-carcinoma-decision";
const reason = (id: string, summary: string) => ({ claim: npcId(id), summary });

export const decisions: DecisionModelInput[] = [{
  id: npcDecisionId,
  title: "Trial evidence for nasopharyngeal carcinoma by stage of care",
  situation: s.npc,
  options: [
    {
      id: npcId("cisplatin-radiotherapy"), label: "Cisplatin during radiotherapy, then cisplatin with fluorouracil",
      appliesTo: s.locallyAdvanced, intervention: arms.int0099.intervention,
      argumentsFor: [reason("int0099-pfs-3y", "Many more people were free of progression at three years than with radiotherapy alone."),
        reason("int0099-os-3y", "More people were alive at three years.")],
      argumentsAgainst: [],
    },
    {
      id: npcId("gp-induction"), label: "Gemcitabine and cisplatin first, then cisplatin with radiotherapy",
      appliesTo: s.gemInduction, intervention: arms.gem2012.intervention,
      argumentsFor: [reason("gem2012-rfs-hr", "Fewer people had the cancer return or died."),
        reason("gem2012-os-hr", "More people were alive at five years.")],
      argumentsAgainst: [reason("gem2012-ae", "Short-term side effects were more frequent.")],
    },
    {
      id: npcId("sintilimab-curative"), label: "Sintilimab added to induction treatment and radiotherapy with cisplatin",
      appliesTo: s.highRisk, intervention: arms.continuum.intervention, uncertainties: [curativeGap.id],
      conflictsWith: [npcId("camrelizumab-adjuvant")],
      argumentsFor: [reason("cont-efs-hr", "More people were free of relapse at three years.")],
      argumentsAgainst: [reason("cont-ae", "Serious side effects were more frequent."),
        reason("cont-irae", "Some people had serious immune-related side effects.")],
    },
    {
      id: npcId("camrelizumab-adjuvant"), label: "Camrelizumab after induction treatment and radiotherapy are finished",
      appliesTo: s.afterCurative, intervention: arms.dipper.intervention, uncertainties: [curativeGap.id],
      requiresPrior: ["gemcitabine", "cisplatin"], conflictsWith: [npcId("sintilimab-curative")],
      argumentsFor: [reason("dipper-efs-hr", "More people were free of relapse at three years than with observation.")],
      argumentsAgainst: [reason("dipper-ae", "Serious side effects were more frequent than with observation.")],
    },
    {
      id: npcId("gp-first-line"), label: "Gemcitabine and cisplatin as first treatment for recurrent or metastatic disease",
      appliesTo: s.firstLine, intervention: arms.gem2011.intervention,
      argumentsFor: [reason("gem2011-pfs-hr", "It delayed progression compared with the older cisplatin combination."),
        reason("gem2011-os-hr", "People lived longer."),
        reason("gem2011-stop", "Fewer people stopped because of side effects.")],
      argumentsAgainst: [reason("jup-os-hr", "Among people without prior checkpoint treatment, adding toripalimab reduced the hazard of death compared with chemotherapy alone (HR 0.63)."),
        reason("cap-os-hr", "In a separate trial without prior checkpoint treatment, survival also favoured adding camrelizumab (HR 0.74).")],
    },
    {
      id: npcId("toripalimab-gp"), label: "Toripalimab with gemcitabine and cisplatin as first treatment",
      appliesTo: s.firstLineAntibody, intervention: arms.jupiter.intervention, uncertainties: [antibodyGap.id],
      argumentsFor: [reason("jup-pfs-hr", "It delayed progression compared with the chemotherapy alone."),
        reason("jup-os-hr", "People lived longer.")],
      argumentsAgainst: [reason("jup-irae", "Serious immune-related side effects were more frequent.")],
    },
    {
      id: npcId("camrelizumab-gp"), label: "Camrelizumab with gemcitabine and cisplatin as first treatment",
      appliesTo: s.firstLineAntibody, intervention: arms.captain.intervention, uncertainties: [antibodyGap.id],
      argumentsFor: [reason("cap-pfs-hr", "It delayed progression compared with the chemotherapy alone."),
        reason("cap-os-hr", "More people were alive at five years.")],
      argumentsAgainst: [reason("cap-sae", "Serious adverse events were somewhat more frequent.")],
    },
    {
      id: npcId("tislelizumab-gp"), label: "Tislelizumab with gemcitabine and cisplatin as first treatment",
      appliesTo: s.firstLineAntibody, intervention: arms.rationale.intervention, uncertainties: [antibodyGap.id],
      argumentsFor: [reason("r309-pfs-hr", "It delayed progression compared with the chemotherapy alone.")],
      argumentsAgainst: [reason("r309-os-hr", "The survival estimate favoured tislelizumab (HR 0.73), but the confidence interval included no difference."),
        reason("r309-imae", "Immune-related side effects were more frequent.")],
    },
    {
      id: npcId("pembrolizumab-later"), label: "Pembrolizumab alone for disease that has grown after earlier treatment",
      appliesTo: s.afterPlatinum, intervention: arms.keynote.intervention,
      argumentsFor: [reason("kn122-trae", "Serious treatment-related side effects were much less frequent.")],
      argumentsAgainst: [reason("kn122-os-hr", "A randomised trial did not show that people live longer than with single-drug treatment.")],
    },
    {
      id: npcId("toripalimab-later"), label: "Toripalimab alone for disease that has grown after earlier treatment",
      appliesTo: s.afterPlatinum, intervention: arms.polaris.intervention,
      argumentsFor: [reason("polaris-orr", "About one person in five had a response in a single-group study."),
        reason("polaris-os", "The study reports how long people lived, with no comparison group.")],
      argumentsAgainst: [reason("polaris-pfs", "For half of people the disease had progressed within about two months.")],
    },
  ],
}];
