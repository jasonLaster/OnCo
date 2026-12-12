import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { adjuvant, first, hcc, himalaya, im150, leap, reflect, taceEligible } from "./situations";

const reason = (id: string, summary: string) => ({ claim: "hcc-" + id, summary });
const indirect = reason("indirect-choice", "Separate trials cannot establish which immunotherapy combination extends life most.");
const firstLine: DecisionOptionInput[] = [
  {
    id: "hcc-atezo-bev", label: "Atezolizumab plus bevacizumab after endoscopic assessment and management of varices",
    appliesTo: im150, intervention: arms.im150.intervention,
    argumentsFor: [reason("im150-os", "Longer survival than with sorafenib."), reason("im150-pfs", "Longer time alive without progression.")],
    argumentsAgainst: [reason("im150-safety", "Severe treatment-related events were common even after screening for bleeding risk."), indirect],
    uncertainties: ["hcc-no-im150-vs-stride", "hcc-no-im150-vs-cm9dw"],
  },
  {
    id: "hcc-stride", label: "STRIDE with a single dose of tremelimumab and regular durvalumab",
    appliesTo: himalaya, intervention: arms.stride.intervention,
    argumentsFor: [reason("stride-os", "The survival advantage over sorafenib persisted with longer follow-up.")],
    argumentsAgainst: [reason("stride-safety", "Severe events occurred in both groups."), indirect], uncertainties: ["hcc-no-im150-vs-stride", "hcc-no-stride-vs-cm9dw"],
  },
  {
    id: "hcc-nivo-ipi", label: "Nivolumab plus ipilimumab followed by nivolumab",
    appliesTo: first, intervention: arms.cm9dw.intervention,
    argumentsFor: [reason("cm9dw-os", "Longer overall survival than with investigator choice of lenvatinib or sorafenib.")],
    argumentsAgainst: [reason("cm9dw-early", "More deaths early in treatment."), reason("cm9dw-safety", "More treatment-related deaths."), indirect],
    uncertainties: ["hcc-no-im150-vs-cm9dw", "hcc-no-stride-vs-cm9dw"],
  },
  {
    id: "hcc-durvalumab", label: "Durvalumab alone in the HIMALAYA population",
    appliesTo: himalaya, intervention: arms.durva.intervention,
    argumentsFor: [reason("durva-os", "Met the secondary survival non-inferiority criterion versus sorafenib.")],
    argumentsAgainst: [reason("durva-safety", "Severe events were common even with durvalumab alone.")],
  },
  {
    id: "hcc-lenvatinib", label: "Lenvatinib alone",
    appliesTo: reflect, intervention: arms.reflect.intervention,
    argumentsFor: [reason("reflect-os", "Met the survival non-inferiority criterion versus sorafenib.")],
    argumentsAgainst: [reason("reflect-safety", "High blood pressure was more frequent with lenvatinib.")],
  },
  {
    id: "hcc-lenvatinib-pembro", label: "Adding pembrolizumab to lenvatinib in the negative first-line study",
    appliesTo: leap, intervention: arms.leap.intervention,
    argumentsAgainst: [reason("leap-safety", "Severe liver enzyme elevations were more frequent with pembrolizumab."),
      reason("leap-os", "No established survival gain."), reason("leap-pfs", "Progression-free survival also missed its planned threshold.")],
  },
];

const afterLocalTreatment: DecisionOptionInput[] = [
  {
    id: "hcc-surveillance", label: "Active surveillance after resection or ablation for high-risk disease",
    appliesTo: adjuvant, intervention: arms.im050.comparator,
    argumentsFor: [reason("im050-rfs", "The early advantage of adjuvant treatment did not persist."),
      reason("im050-os", "Overall survival remains uncertain."), reason("im050-safety", "Fewer severe events with surveillance.")],
  },
];

const adjuvantAfterLocal: DecisionOptionInput[] = [
  {
    id: "hcc-adjuvant-atezo-bev", label: "Adjuvant atezolizumab plus bevacizumab after resection or ablation, argued against",
    appliesTo: adjuvant, intervention: arms.im050.intervention,
    argumentsAgainst: [reason("im050-rfs", "The early advantage in recurrence-free survival was lost with longer follow-up."),
      reason("im050-os", "Overall survival remains uncertain, and the point estimate did not favour treatment."),
      reason("im050-safety", "Severe events were more frequent than with surveillance."),
      reason("us-label-atezo-bev", "The US label covers it for unresectable or metastatic disease, not after resection or ablation.")],
  },
];

// EMERALD-1 (PMID 39798579), appendix, protocol Table 7. These are local TACE alternatives.
// Mitomycin C was also permitted but is outside the safety engine's CYTOTOXIC list.
const taceChemotherapy = [["doxorubicin"], ["epirubicin"], ["cisplatin"]];
const embolisation: DecisionOptionInput[] = [
  {
    id: "hcc-tace-durva-bev", label: "Chemoembolisation with durvalumab and bevacizumab",
    appliesTo: taceEligible, intervention: arms.emerald.intervention,
    coAdministered: taceChemotherapy,
    uncertainties: ["hcc-emerald-os-pending"],
    argumentsFor: [reason("emerald-pfs", "Longer progression-free survival versus chemoembolisation with placebo. The report left overall survival open.")],
  },
  {
    id: "hcc-tace-durva", label: "Chemoembolisation with durvalumab alone",
    appliesTo: taceEligible, intervention: arms.emeraldDurva.intervention,
    coAdministered: taceChemotherapy,
    uncertainties: ["hcc-emerald-durva-os-pending"],
    argumentsAgainst: [reason("emerald-durva-pfs", "No clear progression-free survival gain versus chemoembolisation with placebo.")],
  },
];

// A match describes the population studied, including the trials that missed their endpoints.
export const decisions: DecisionModelInput[] = [{
  id: "hcc-treatment-decision", situation: hcc,
  title: "Hepatocellular carcinoma trial evidence after resection or ablation, with chemoembolisation and at first systemic treatment",
  options: [firstLine, [...afterLocalTreatment, ...adjuvantAfterLocal], embolisation].flatMap(group => group.map(option => ({
    ...option, conflictsWith: group.filter(other => other.id !== option.id).map(other => other.id),
  }))),
}];
