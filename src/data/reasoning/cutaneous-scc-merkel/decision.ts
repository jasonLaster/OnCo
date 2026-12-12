import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { adjuvantGap, csccGap, merkelGap } from "./claims-absence";
import { csccm } from "./cohorts";
import * as s from "./situations";

export const csccDecisionId = "cutaneous-scc-decision";
export const merkelDecisionId = "merkel-cell-decision";
const reason = (id: string, summary: string) => ({ claim: csccm(id), summary });
const rejection = [
  reason("sot-rejection", "With an organ transplant, more than a third of recipients given these drugs had rejection within a year."),
  reason("sot-graft-loss", "Some lost the transplanted organ."),
];

export const decisions: DecisionModelInput[] = [{
  id: csccDecisionId,
  title: "Immunotherapy evidence for skin squamous cell carcinoma by stage of care",
  situation: s.cscc,
  options: [
    {
      id: csccm("adjuvant-cemiplimab"), label: "Cemiplimab after surgery and radiotherapy for high-risk disease",
      appliesTo: s.adjuvant, intervention: arms.cpost.intervention,
      argumentsFor: [reason("cpost-dfs", "A placebo-controlled trial found fewer recurrences or deaths."),
        reason("cpost-locoregional", "Recurrence near the original site was less frequent."),
        reason("cpost-distant", "Spread to distant sites was less frequent.")],
      argumentsAgainst: [reason("cpost-ae", "Serious side effects were more frequent than with placebo."),
        reason("cpost-stop", "More people had to stop because of side effects."), ...rejection],
    },
    {
      id: csccm("neoadjuvant-cemiplimab"), label: "Cemiplimab before surgery for resectable disease",
      appliesTo: s.neoadjuvant, intervention: arms.cemiplimab.intervention,
      argumentsFor: [reason("neo-pcr", "In a single-group study, about half of tumours had no living cancer at surgery."),
        reason("neo-efs-54m", "Most people were still free of an event at the final analysis.")],
      argumentsAgainst: [reason("neo-ae", "Some people had serious adverse events before or around surgery."), ...rejection],
    },
    {
      id: csccm("cemiplimab-advanced"), label: "Cemiplimab for advanced disease that surgery or radiotherapy cannot cure",
      appliesTo: s.advanced, intervention: arms.cemiplimab.intervention, uncertainties: [csccGap.id],
      argumentsFor: [reason("emp-mets-orr", "Tumours shrank in about half of people with metastatic disease."),
        reason("emp-la-orr", "Responses also occurred in locally advanced disease."),
        reason("emp-final-orr", "The response rate held up with longer follow-up.")],
      argumentsAgainst: [reason("emp-final-sae", "Serious side effects occurred in about a third of people."), ...rejection],
    },
    {
      id: csccm("pembrolizumab-advanced"), label: "Pembrolizumab for advanced disease that surgery or radiotherapy cannot cure",
      appliesTo: s.advanced, intervention: arms.pembrolizumab.intervention, uncertainties: [csccGap.id],
      argumentsFor: [reason("kn629-rm-orr", "About a third of people with recurrent or metastatic disease responded."),
        reason("kn629-la-orr", "Half of people with locally advanced disease responded.")],
      argumentsAgainst: [reason("kn629-ae", "Serious treatment-related side effects occurred in some people."), ...rejection],
    },
  ],
}, {
  id: merkelDecisionId,
  title: "Immunotherapy evidence for Merkel cell carcinoma by stage of care",
  situation: s.mcc,
  options: [
    {
      id: csccm("adjuvant-nivolumab-merkel"), label: "Nivolumab after complete removal of Merkel cell carcinoma",
      appliesTo: s.resectedMcc, intervention: arms.admec.intervention, uncertainties: [adjuvantGap.id],
      argumentsFor: [reason("admec-dfs", "Fewer recurrences were seen than with observation, in an early analysis that could be chance.")],
      argumentsAgainst: [reason("admec-ae", "Serious adverse events were much more frequent than under observation.")],
    },
    {
      id: csccm("avelumab-first-line"), label: "Avelumab as first systemic treatment for metastatic disease",
      appliesTo: s.metastaticFirst, intervention: arms.avelumab.intervention, uncertainties: [merkelGap.id],
      argumentsFor: [reason("jav-b-orr", "Some tumours shrank, and many of those responses lasted."),
        reason("jav-b-os", "Some people lived for years after starting.")],
      argumentsAgainst: [reason("jav-b-ae", "Some people had serious treatment-related side effects.")],
    },
    {
      id: csccm("pembrolizumab-first-line"), label: "Pembrolizumab as first systemic treatment for advanced disease",
      appliesTo: s.firstLineMcc, intervention: arms.pembrolizumab.intervention, uncertainties: [merkelGap.id],
      argumentsFor: [reason("kn17-orr", "More than half of people had a response in a single-group study."),
        reason("kn17-os-3y", "More than half were alive at three years.")],
      argumentsAgainst: [reason("kn17-ae", "Serious side effects were common enough to stop treatment in some.")],
    },
    {
      id: csccm("retifanlimab-first-line"), label: "Retifanlimab as first systemic treatment for advanced disease",
      appliesTo: s.firstLineMcc, intervention: arms.retifanlimab.intervention,
      argumentsFor: [reason("pod-orr", "More than half of people had a response in a single-group study."),
        reason("pod-os-3y", "Many were alive at three years.")],
      argumentsAgainst: [reason("pod-ae", "Some people had serious immune-related side effects.")],
    },
    {
      id: csccm("avelumab-after-chemotherapy"), label: "Avelumab after chemotherapy has stopped working",
      appliesTo: s.afterChemo, intervention: arms.avelumab.intervention,
      argumentsFor: [reason("jav-a-orr", "About a third of people had a response."),
        reason("jav-a-os", "A quarter were alive at five years.")],
      argumentsAgainst: [reason("jav-a-ae", "A few people had serious treatment-related side effects.")],
    },
  ],
}];
