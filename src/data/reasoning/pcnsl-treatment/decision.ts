import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms, rmpva } from "./bindings";
import * as s from "./situations";

export const modelId = "pcnsl-treatment-decision";
const reason = (key: string, summary: string) => ({ claim: "pcnsl-" + key, summary });
const induction = s.intensive(s.induction);
const transplantCognition = reason("ielsg32-cognition", "Attention and planning improved after transplant and declined after radiation.");
const radiationComparison = reason("ielsg32-pfs", "The second randomisation found no clear difference in disease control. It did not prove equivalence.");
const precisSurvival = reason("precis-os", "Long-term follow-up found no significant difference in overall survival.");
const landmark = reason("alliance-landmark", "Among those who completed consolidation, the difference from its start was uncertain.");
const older = reason("anocef-pfs", "Both groups had the same reported rate of survival without progression at one year. The trial did not establish equivalence.");

export const decisions: DecisionModelInput[] = [{
  id: modelId, title: "Treatment for primary central nervous system lymphoma", situation: s.disease,
  options: [
    {
      id: "pcnsl-matrix", label: "MATRix induction with methotrexate, cytarabine, thiotepa and rituximab",
      appliesTo: induction, intervention: arms.doublet.intervention,
      argumentsFor: [
        reason("matrix-doublet", "More people had a complete remission than with the two-drug combination."),
        reason("matrix-triplet", "Complete remission was also more frequent than with the three-drug combination."),
        reason("matrix-doublet-os", "More people were alive at seven years than in the two-drug arm."),
        reason("matrix-triplet-os", "Seven-year survival was also higher than in the three-drug arm of the same study."),
      ],
      argumentsAgainst: [reason("matrix-toxicity", "Severe effects on blood cells were more frequent with all four drugs.")],
    },
    {
      id: "pcnsl-doublet", label: "High-dose methotrexate and cytarabine", appliesTo: induction, intervention: arms.doublet.comparator,
      argumentsFor: [reason("cytarabine-cr", "More people reached complete remission than with methotrexate alone.")],
      argumentsAgainst: [
        reason("cytarabine-toxicity", "Severe blood cell toxicity was more common with both drugs."),
        reason("matrix-doublet", "Fewer people reached complete remission than with the four-drug combination."),
        reason("matrix-doublet-os", "Fewer people were alive at seven years than with the four-drug combination."),
      ],
    },
    {
      id: "pcnsl-mtx", label: "High-dose methotrexate alone", appliesTo: induction, intervention: arms.cytarabine.comparator,
      argumentsFor: [reason("cytarabine-toxicity", "Severe effects on blood cells were less frequent with one drug.")],
      argumentsAgainst: [reason("cytarabine-cr", "Fewer people had a complete remission with one drug.")],
    },
    {
      id: "pcnsl-triplet", label: "Rituximab, methotrexate and cytarabine", appliesTo: induction, intervention: arms.triplet.comparator,
      argumentsFor: [reason("matrix-toxicity", "The four-drug regimen caused more severe blood cell toxicity.")],
      argumentsAgainst: [
        reason("matrix-triplet", "Complete remission was less frequent than with all four drugs."),
        reason("matrix-triplet-os", "Seven-year survival was lower than with all four drugs."),
      ],
    },
    {
      id: "pcnsl-r-mbvp", label: "Adding rituximab to methotrexate, carmustine, teniposide and prednisone",
      appliesTo: induction, intervention: arms.hovon.intervention, coAdministered: [["cytarabine"]],
      argumentsAgainst: [reason("hovon-efs", "HOVON found no clear benefit from adding rituximab here. It did not test removing it from the MATRix regimen.")],
    },
    {
      id: "pcnsl-asct", label: "Carmustine and thiotepa with autologous transplant after a MATRix response",
      appliesTo: s.intensive(s.ielsg43), intervention: arms.ielsg43.intervention, conflictsWith: ["pcnsl-r-devic", "pcnsl-wbrt"],
      argumentsFor: [
        reason("ielsg43-pfs", "Transplant kept more people alive without progression than conventional consolidation."),
        reason("ielsg43-os", "Overall survival also improved against that same comparator."),
        transplantCognition, radiationComparison,
      ],
      argumentsAgainst: [reason("ielsg43-harm", "More fatal serious events occurred after transplant.")],
    },
    {
      id: "pcnsl-r-devic", label: "R-DeVIC consolidation without transplant", appliesTo: s.intensive(s.ielsg43),
      intervention: arms.ielsg43.comparator, conflictsWith: ["pcnsl-asct", "pcnsl-wbrt"],
      argumentsFor: [reason("ielsg43-harm", "Fewer fatal serious events occurred after this treatment.")],
      argumentsAgainst: [reason("ielsg43-pfs", "Disease control was worse than with transplant."), reason("ielsg43-os", "Overall survival also favoured transplant.")],
    },
    {
      id: "pcnsl-other-asct", label: "Carmustine and thiotepa with autologous transplant after initial disease control",
      appliesTo: s.otherConsolidation, intervention: arms.ielsg32.intervention, conflictsWith: ["pcnsl-wbrt"],
      argumentsFor: [transplantCognition, radiationComparison],
    },
    {
      id: "pcnsl-wbrt", label: "Whole-brain radiotherapy after initial disease control", appliesTo: s.intensive(s.ielsg32),
      intervention: arms.ielsg32.comparator, conflictsWith: ["pcnsl-asct", "pcnsl-other-asct", "pcnsl-r-devic"],
      argumentsFor: [radiationComparison], argumentsAgainst: [transplantCognition],
    },
    {
      id: "pcnsl-precis-asct", label: "Thiotepa, busulfan and cyclophosphamide with autologous transplant",
      appliesTo: s.responding(s.precis), intervention: arms.precis.intervention, conflictsWith: ["pcnsl-precis-wbrt"],
      argumentsFor: [
        reason("precis-pfs", "Both arms met their individual disease control targets."),
        reason("precis-cognition", "Fewer people had a decline in thinking skills after transplant."),
      ],
      argumentsAgainst: [precisSurvival, reason("precis-deaths", "Five of 44 people given the transplant died of its side effects.")],
    },
    {
      id: "pcnsl-precis-wbrt", label: "Whole-brain radiotherapy at the dose used in PRECIS",
      appliesTo: s.responding(s.precis), intervention: arms.precis.comparator, conflictsWith: ["pcnsl-precis-asct"],
      argumentsFor: [reason("precis-pfs", "Radiation met the trial’s disease control target.")],
      argumentsAgainst: [
        precisSurvival, reason("precis-cognition", "Long-term decline in thinking skills was more frequent after radiation."),
        reason("precis-deaths", "Four of 53 people given radiotherapy died of treatment side effects."),
      ],
    },
    {
      id: "pcnsl-alliance-asct", label: "Carmustine and thiotepa with transplant in the Alliance study",
      appliesTo: s.responding(s.alliance), intervention: arms.alliance.intervention, conflictsWith: ["pcnsl-ea"],
      argumentsFor: [reason("alliance-pfs", "Disease control favoured the transplant plan from assignment before induction.")],
      argumentsAgainst: [
        landmark,
        reason("alliance-os", "No clear overall survival difference was established between the planned consolidation strategies."),
      ],
    },
    {
      id: "pcnsl-ea", label: "Etoposide and cytarabine consolidation without transplant",
      appliesTo: s.responding(s.alliance), intervention: arms.alliance.comparator, conflictsWith: ["pcnsl-alliance-asct"],
      argumentsFor: [landmark],
      argumentsAgainst: [reason("alliance-pfs", "More people assigned to this plan progressed or died even before consolidation.")],
    },
    {
      id: "pcnsl-low-dose", label: "Low-dose whole-brain radiotherapy with R-MPV-A",
      appliesTo: s.responding(s.rtog), intervention: arms.rtog.intervention, coAdministered: [rmpva],
      argumentsFor: [reason("rtog-pfs", "Adding low-dose radiation improved disease control compared with the same medicines alone.")],
      argumentsAgainst: [reason("rtog-os", "The trial did not establish longer survival or compare low-dose radiation with transplant.")],
    },
    {
      id: "pcnsl-omit-wbrt", label: "Omit whole-brain radiation after high-dose methotrexate",
      appliesTo: s.responding(s.german), intervention: arms.german.comparator,
      coAdministered: [["methotrexate"], ["methotrexate", "ifosfamide"], ["methotrexate", "cytarabine"], ["methotrexate", "ifosfamide", "cytarabine"]],
      argumentsFor: [reason("g-toxicity", "Among people in sustained complete remission, neurological harm was less frequent without radiation.")],
      argumentsAgainst: [reason("g-final-os", "The German trial could not rule out a survival loss. People without complete remission received cytarabine when radiation was omitted.")],
    },
    {
      id: "pcnsl-mpva", label: "Methotrexate, procarbazine, vincristine and cytarabine without radiation",
      appliesTo: s.nonTransplant, intervention: arms.anocef.intervention, argumentsFor: [older], conflictsWith: ["pcnsl-mtx-tmz"],
    },
    {
      id: "pcnsl-mtx-tmz", label: "Methotrexate and temozolomide without radiation",
      appliesTo: s.nonTransplant, intervention: arms.anocef.comparator, argumentsFor: [older], conflictsWith: ["pcnsl-mpva"],
    },
    {
      id: "pcnsl-marta", label: "Short induction and planned transplant for selected fit older adults",
      appliesTo: s.marta, intervention: arms.marta.intervention,
      argumentsFor: [reason("marta-pfs", "Some people remained free of progression, but the single-arm study missed its efficacy target.")],
      argumentsAgainst: [reason("marta-deaths", "Infections caused treatment-related deaths. There was no control group.")],
    },
    {
      id: "pcnsl-ibrutinib", label: "Ibrutinib alone for relapsed or refractory disease",
      appliesTo: s.relapse, intervention: arms.iloc.intervention,
      argumentsFor: [reason("iloc-cr", "Some people had complete responses. The study included eye lymphoma and had no control group.")],
      argumentsAgainst: [reason("iloc-infection", "A serious fungal lung infection was fatal in one case.")],
    },
  ],
}];
