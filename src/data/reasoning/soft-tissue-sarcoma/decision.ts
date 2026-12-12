import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

const arg = (key: string, summary: string) => ({ claim: id(key), summary });
export const decisions: DecisionModelInput[] = [{
  id: "soft-tissue-sarcoma-decision", title: "Adult soft-tissue sarcoma by histology, site and previous treatment", situation: s.sts,
  options: [
    {
      id: id("standard"), label: "Epirubicin plus ifosfamide before surgery for high-risk limb or trunk wall disease",
      appliesTo: s.branches(s.local), intervention: arms.isg.comparator,
      argumentsFor: [arg("isg-os", "Overall survival favoured the standard regimen."),
        arg("isg-dfs", "Choosing chemotherapy by subtype did not improve disease-free survival.")],
      argumentsAgainst: [arg("isg-neutropenia", "Severely low neutrophil counts were more common.")],
    },
    {
      id: id("surgery"), label: "Surgery alone for a resectable primary retroperitoneal sarcoma",
      appliesTo: s.branches(s.retro), intervention: arms.strass.comparator,
      argumentsFor: [arg("strass-rfs", "Adding radiation did not clearly improve abdominal recurrence-free survival overall."),
        arg("strass-serious", "Serious adverse events were less frequent with surgery alone.")],
    },
    {
      id: id("radiotherapy"), label: "Discuss the evidence for radiotherapy before retroperitoneal surgery",
      appliesTo: s.branches(s.retro), intervention: arms.strass.intervention,
      argumentsAgainst: [arg("strass-rfs", "The trial did not establish routine benefit for abdominal disease control."),
        arg("strass-lymphopenia", "Severely low lymphocyte counts were more frequent."),
        arg("strass-serious", "Serious adverse events were more common.")],
    },
    {
      id: id("doxorubicin"), label: "First-line doxorubicin alone", appliesTo: s.branches(s.first), intervention: arms.eortc.comparator,
      argumentsFor: [arg("eortc-fever", "Less fever with low neutrophils than with added ifosfamide."),
        arg("geddis-landmark", "Gemcitabine plus docetaxel did not improve early disease control."),
        arg("geddis-os", "GeDDiS found no clear overall survival advantage for gemcitabine plus docetaxel over doxorubicin."),
        arg("announce-os", "Adding olaratumab failed to confirm the survival gain seen in the earlier trial.")],
      argumentsAgainst: [arg("eortc-response", "Fewer tumours shrank than with added ifosfamide.")],
    },
    {
      id: id("ifosfamide"), label: "Doxorubicin plus ifosfamide for fit adults with high-grade sarcoma when shrinkage matters for symptoms",
      appliesTo: s.branches(s.first), intervention: arms.eortc.intervention,
      argumentsFor: [arg("eortc-response", "More tumours shrank."), arg("eortc-pfs", "The combination delayed progression.")],
      argumentsAgainst: [arg("eortc-os", "A survival benefit was not established."), arg("eortc-fever", "Severe fever with low neutrophils was more common.")],
      uncertainties: [id("cell-addition")],
    },
    {
      id: id("lms-combination"), label: "First-line doxorubicin plus trabectedin then trabectedin maintenance for leiomyosarcoma",
      appliesTo: s.branches(s.lms), intervention: arms.lms.intervention,
      argumentsFor: [arg("lms-os", "People lived longer than with doxorubicin alone."), arg("lms-pfs", "Progression was delayed.")],
      argumentsAgainst: [arg("lms-fever", "Severe fever with low neutrophils was more common.")],
      uncertainties: [id("no-lms-doublets")],
    },
    {
      id: id("geddis"), label: "First-line gemcitabine plus docetaxel", appliesTo: s.branches(s.first), intervention: arms.geddis.intervention,
      argumentsAgainst: [arg("geddis-landmark", "No clear improvement in disease control at the planned assessment."),
        arg("geddis-os", "No clear survival advantage over doxorubicin."), arg("geddis-fatigue", "More severe fatigue."),
        arg("geddis-delay", "More dose delays."), arg("geddis-stop", "More people stopped early for toxicity.")],
      uncertainties: [id("no-lms-doublets")],
    },
    {
      id: id("pazopanib"), label: "Pazopanib after chemotherapy for metastatic non-adipocytic sarcoma",
      appliesTo: s.branches(s.palette), intervention: arms.palette.intervention,
      argumentsFor: [arg("palette-pfs", "The cancer stayed under control longer than with placebo.")],
      argumentsAgainst: [arg("palette-os", "Longer survival was not established."), arg("palette-hypertension", "High blood pressure was more common.")],
    },
    {
      id: id("trabectedin"), label: "Later-line trabectedin for liposarcoma or leiomyosarcoma",
      appliesTo: s.branches(s.previouslyTreated), intervention: arms.trab.intervention,
      argumentsFor: [arg("trab-pfs", "Disease control lasted longer than with dacarbazine.")],
      argumentsAgainst: [arg("trab-os", "Survival was not clearly longer."), arg("trab-stop", "More people stopped because of toxicity."),
        arg("trab-ck", "Severe muscle enzyme elevations were more common.")],
    },
    {
      id: id("dacarbazine"), label: "Later-line dacarbazine for liposarcoma or leiomyosarcoma",
      appliesTo: s.branches(s.previouslyTreated), intervention: arms.trab.comparator,
      argumentsFor: [arg("trab-stop", "Fewer people stopped for toxicity than with trabectedin.")],
      argumentsAgainst: [arg("trab-pfs", "Disease control was shorter than with trabectedin.")],
    },
    {
      id: id("eribulin"), label: "Later-line eribulin for dedifferentiated, myxoid, round cell or pleomorphic liposarcoma", appliesTo: s.branches(s.laterLipo), intervention: arms.eri.intervention,
      argumentsFor: [arg("eri-os", "Overall survival favoured eribulin over dacarbazine in the trial as a whole, which included liposarcoma and leiomyosarcoma."),
        arg("eri-lipo-os", "Survival favoured eribulin in the liposarcoma subgroup."),
        arg("eri-lipo-pfs", "Progression was also delayed in this subgroup.")],
      argumentsAgainst: [arg("eri-severe", "In the full trial severe side effects were more common with eribulin.")],
    },
    {
      id: id("afami-cel"), label: "Afamitresgene autoleucel for previously treated synovial sarcoma with eligible HLA and tumour MAGE-A4",
      appliesTo: s.branches(s.synovial), intervention: arms.spear.intervention,
      argumentsFor: [arg("spear-response", "Some infused patients responded in a single-arm study.")],
      argumentsAgainst: [arg("spear-os", "Without a comparison group, survival after infusion in the mixed cohort cannot show whether afami-cel prolonged life."),
        arg("spear-crs", "Cytokine release syndrome was common in the mixed cohort."),
        arg("spear-icans", "Neurological toxicity was reported."), arg("spear-neutropenia", "Severely low neutrophil counts were frequent.")],
      uncertainties: [id("no-afami-comparison")],
    },
  ],
}];
