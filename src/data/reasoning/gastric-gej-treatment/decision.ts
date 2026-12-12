import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { claudin, cpsOne, doublePositive, gastric, matterhorn, peri, positive } from "./situations";

const reason = (id: string, summary: string) => ({ claim: "gge-" + id, summary });
const immunotherapy = (s: Situation): Situation => ({ ...s, checkpointEligibility: ["eligible"] });
const advanced = ["gge-nivolumab", "gge-pembrolizumab", "gge-zolbetuximab"];
const alternatives = (id: string) => advanced.filter(other => other !== id);

// These are selected trial strategies. The main KEYNOTE-585 comparison and
// nonrandomised omission studies inform the limits of the perioperative evidence.
const options: DecisionOptionInput[] = [
  {
    id: "gge-flot", label: "Perioperative FLOT for locally advanced resectable disease",
    appliesTo: peri, intervention: arms.flot.intervention,
    argumentsFor: [reason("flot-os", "Longer survival than with epirubicin-based chemotherapy.")],
    argumentsAgainst: [reason("msi-os", "With high microsatellite instability, the benefit of adding chemotherapy to surgery remains uncertain."),
      reason("mh-os", "Adding durvalumab improved survival in the perioperative trial.")],
    conflictsWith: ["gge-durvalumab"],
  },
  {
    id: "gge-durvalumab", label: "Durvalumab with perioperative FLOT followed by durvalumab",
    appliesTo: immunotherapy(matterhorn), intervention: arms.mh.intervention,
    argumentsFor: [reason("mh-efs", "Longer event-free survival."), reason("mh-os", "The final analysis showed longer overall survival.")],
    argumentsAgainst: [reason("mh-ae", "Severe events were common in both groups."),
      reason("msi-os", "The need for chemotherapy in mismatch repair deficient disease is uncertain."),
      reason("k585-efs", "A separate trial with pembrolizumab and a cisplatin doublet missed its event-free survival threshold."),
      reason("k585-os", "The pembrolizumab trial also found no clear survival gain. The regimens are not interchangeable.")],
    conflictsWith: ["gge-flot"],
  },
  {
    id: "gge-nivolumab", label: "First-line nivolumab with FOLFOX or CAPOX",
    appliesTo: immunotherapy(cpsOne), intervention: arms.cm.intervention,
    argumentsFor: [reason("cm-one-os", "Longer survival in the positive score group."),
      reason("cm-all-os", "Survival also improved across the full chemotherapy comparison, which included oesophageal cancer."),
      reason("cm-os", "Survival benefit persisted in the primary higher score group."),
      reason("cm-pfs", "Longer time before progression or death in that primary group."),
      reason("us-label-nivolumab", "The US label allows it with a score of 1 or more.")],
    argumentsAgainst: [reason("cm-ae", "More severe treatment-related events."),
      reason("eu-label-nivolumab", "The EU authorisation covers only a score of 5 or more."),
      reason("nice-ta857", "NICE recommends it only for a score of 5 or more, and only on the commercial arrangement."),
      reason("cm-cps0-label", "For a score below 1 the label's exploratory estimate had an interval that included no difference."),
      reason("cm-os-interaction-5-claim", "The interim survival effect differed across the PD-L1 combined positive score cutoff of five."),
      reason("overlap", "Where both markers are positive, separate trials cannot rank the options.")],
    uncertainties: ["gge-no-zol-vs-cm"], conflictsWith: alternatives("gge-nivolumab"),
  },
  {
    id: "gge-pembrolizumab", label: "First-line pembrolizumab with platinum and a fluoropyrimidine",
    appliesTo: immunotherapy(cpsOne), intervention: arms.k859.intervention,
    argumentsFor: [reason("k859-os", "Longer survival across all randomised participants."),
      reason("k859-one-os", "Longer survival in the positive score group."), reason("k859-high-os", "Benefit persisted in the higher score group."),
      reason("us-label-pembrolizumab", "The US label allows it with a score of 1 or more."),
      reason("eu-label-pembrolizumab", "The EU authorisation also allows it with a score of 1 or more.")],
    argumentsAgainst: [reason("k859-ae", "More severe treatment-related events."),
      reason("k859-cps0-label", "For a score below 1 the label's exploratory estimate had an interval that included no difference."),
      reason("overlap", "Where both markers are positive, separate trials cannot rank the options.")],
    uncertainties: ["gge-no-zol-vs-k859"], conflictsWith: alternatives("gge-pembrolizumab"),
  },
  {
    id: "gge-zolbetuximab", label: "First-line zolbetuximab with modified FOLFOX or CAPOX",
    appliesTo: claudin, intervention: arms.zol.intervention,
    argumentsFor: [reason("spot-os", "Survival improved with modified FOLFOX."), reason("glow-os", "Survival improved with CAPOX."),
      reason("spot-pfs", "Progression was delayed on modified FOLFOX."), reason("glow-pfs", "Progression was delayed on CAPOX.")],
    argumentsAgainst: [reason("zol-ae", "More nausea and vomiting."), reason("overlap", "No direct comparison with checkpoint therapy in people positive for both markers.")],
    uncertainties: ["gge-no-zol-vs-cm", "gge-no-zol-vs-k859"], conflictsWith: alternatives("gge-zolbetuximab"),
  },
  {
    id: "gge-trastuzumab", label: "First-line trastuzumab with cisplatin and a fluoropyrimidine",
    appliesTo: positive, intervention: arms.toga.intervention,
    argumentsFor: [reason("toga-os", "Longer survival than chemotherapy alone in ToGA."),
      reason("toga-high-os", "An exploratory analysis also favoured trastuzumab with higher target expression."),
      reason("k811-low-os", "With a negative immune marker score, adding pembrolizumab did not show a clear survival advantage.")],
    argumentsAgainst: [reason("k811-one-os", "For a positive immune marker score, a later study favoured adding pembrolizumab.")],
    conflictsWith: ["gge-trastuzumab-pembrolizumab"],
  },
  {
    id: "gge-trastuzumab-pembrolizumab", label: "First-line pembrolizumab with trastuzumab and chemotherapy for PD-L1 CPS ≥1",
    appliesTo: immunotherapy(doublePositive), intervention: arms.k811.intervention,
    argumentsFor: [reason("k811-os", "The global trial showed longer survival."), reason("k811-one-os", "The positive score subgroup also favoured pembrolizumab."),
      reason("k811-one-pfs", "Longer time without progression in the positive score group.")],
    argumentsAgainst: [reason("k811-ae", "More severe treatment-related events.")],
    conflictsWith: ["gge-trastuzumab"],
  },
];

export const decisions: DecisionModelInput[] = [{
  id: "gastric-gej-treatment-decision", situation: gastric, options,
  title: "Selected perioperative and first-line trials in gastric and gastro-oesophageal junction adenocarcinoma",
}];
