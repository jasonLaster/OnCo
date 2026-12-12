import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { ambassador, bladder, cis, cm274, first, im011, maintenance, perioperative, perioperativeNoCisplatin, uro } from "./situations";

const reason = (claim: string, summary: string) => ({ claim: "uro-" + claim, summary });
// The postoperative options cover bladder primaries without prior perioperative
// immunotherapy. A trial match here does not determine approval or suitability.
const postoperative = (branches: Situation[]): Situation[] => branches.map(s => ({
  ...s, ...bladder, neoadjuvantImmunotherapy: ["not-given"],
}));
const options: DecisionOptionInput[] = [
  {
    id: "uro-perioperative-durvalumab", label: "Durvalumab with gemcitabine and cisplatin before cystectomy, then durvalumab",
    appliesTo: perioperative, intervention: arms.niagara.intervention,
    argumentsFor: [reason("niagara-efs", "Longer event-free survival."), reason("niagara-os", "Longer survival with the full perioperative strategy.")],
    argumentsAgainst: [reason("niagara-safety", "Severe treatment-related events occurred in both groups."),
      reason("niagara-pcr", "The planned test of complete response did not reach statistical significance.")],
    uncertainties: ["uro-no-switch"],
    conflictsWith: ["uro-adjuvant-nivolumab", "uro-adjuvant-pembrolizumab", "uro-ctdna-atezolizumab"],
  },
  {
    // KEYNOTE-905 / EV-303 (PMID 41707170): people who could not take cisplatin or declined it.
    id: "uro-perioperative-ev-pembrolizumab", label: "Enfortumab vedotin plus pembrolizumab before and after cystectomy when cisplatin is not an option (KEYNOTE-905)",
    appliesTo: perioperativeNoCisplatin, intervention: arms.ev.intervention,
    argumentsFor: [
      { claim: "wave9h-ev303-efs-hr-claim", summary: "Longer event-free survival than surgery alone." },
      { claim: "wave9h-ev303-os-hr-claim", summary: "Longer overall survival than surgery alone." },
      { claim: "wave9h-ev303-pcr-claim", summary: "More people had no cancer left at surgery." },
    ],
    argumentsAgainst: [{ claim: "wave9h-ev303-grade3-claim", summary: "More severe side effects than surgery alone." }],
    conflictsWith: ["uro-adjuvant-nivolumab", "uro-adjuvant-pembrolizumab", "uro-ctdna-atezolizumab"],
  },
  {
    id: "uro-adjuvant-nivolumab", label: "Adjuvant nivolumab after complete resection of high-risk disease",
    appliesTo: postoperative(cm274), intervention: arms.cm274.intervention,
    argumentsFor: [reason("cm274-dfs", "Longer disease-free survival in the full trial."),
      reason("cm274-dfs-positive", "Benefit also seen with tumour PD-L1 expression of at least 1%.")],
    argumentsAgainst: [reason("cm274-os", "The survival advantage remains uncertain."), reason("cm274-safety", "More severe treatment-related events.")],
    uncertainties: ["uro-no-switch"],
    conflictsWith: ["uro-perioperative-ev-pembrolizumab", "uro-perioperative-durvalumab", "uro-adjuvant-pembrolizumab", "uro-ctdna-atezolizumab"],
  },
  {
    id: "uro-adjuvant-pembrolizumab", label: "Adjuvant pembrolizumab in the AMBASSADOR population",
    appliesTo: postoperative(ambassador), intervention: arms.ambassador.intervention,
    argumentsFor: [reason("ambassador-dfs", "Longer time alive without recurrence versus observation.")],
    argumentsAgainst: [reason("ambassador-os", "No clear survival benefit at interim analysis.")],
    conflictsWith: ["uro-perioperative-ev-pembrolizumab", "uro-perioperative-durvalumab", "uro-adjuvant-nivolumab", "uro-ctdna-atezolizumab"],
  },
  {
    id: "uro-ctdna-atezolizumab", label: "Atezolizumab when surveillance detects tumour DNA after cystectomy without visible recurrence",
    appliesTo: postoperative(im011), intervention: arms.im011.intervention,
    argumentsFor: [reason("im011-dfs", "Longer disease-free survival after a positive test."), reason("im011-os", "Longer survival versus placebo."),
      reason("im010-os-positive", "An exploratory IMvigor010 subgroup with detectable tumour DNA at baseline also favoured atezolizumab.")],
    argumentsAgainst: [reason("im011-safety", "Severe adverse events occurred in both groups."),
      reason("im010-os", "IMvigor010 found no clear survival gain in the full population without selection by tumour DNA."),
      reason("im010-dfs", "No clear benefit when treatment was given without selecting for tumour DNA.")],
    conflictsWith: ["uro-perioperative-ev-pembrolizumab", "uro-perioperative-durvalumab", "uro-adjuvant-nivolumab", "uro-adjuvant-pembrolizumab"],
  },
  {
    id: "uro-ev-pembrolizumab", label: "First-line enfortumab vedotin plus pembrolizumab",
    appliesTo: first, intervention: arms.ev.intervention,
    argumentsFor: [reason("ev-os", "Longer survival than platinum chemotherapy."), reason("ev-pfs", "Longer time without progression."),
      reason("ev-orr", "More confirmed responses."), reason("ev-safety", "Fewer severe treatment-related events overall.")],
    argumentsAgainst: [reason("ev-toxicity", "More rash and peripheral nerve symptoms."),
      reason("indirect-choice", "The cisplatin-eligible trials cannot rank the combinations.")],
    uncertainties: ["uro-no-head-to-head", "uro-no-second-line"], conflictsWith: ["uro-nivolumab-gc", "uro-avelumab"],
  },
  {
    id: "uro-nivolumab-gc", label: "First-line nivolumab with gemcitabine and cisplatin, then nivolumab",
    appliesTo: cis, intervention: arms.cm901.intervention,
    argumentsFor: [reason("cm901-os", "Longer survival than with chemotherapy alone."), reason("cm901-pfs", "Longer time without progression.")],
    argumentsAgainst: [reason("cm901-safety", "More severe treatment-related events."), reason("indirect-choice", "No direct comparison against enfortumab plus pembrolizumab.")],
    uncertainties: ["uro-no-head-to-head"], conflictsWith: ["uro-ev-pembrolizumab", "uro-avelumab"],
  },
  {
    id: "uro-avelumab", label: "Switch to avelumab after four to six cycles of gemcitabine and platinum without progression",
    // The structured induction history allows either platinum. requiresPrior is conjunctive.
    appliesTo: maintenance, intervention: arms.javelin.intervention, requiresPrior: ["gemcitabine"],
    argumentsFor: [reason("javelin-os", "Longer survival from maintenance randomisation."), reason("javelin-os-positive", "Benefit also seen in the trial-defined PD-L1-positive group.")],
    argumentsAgainst: [reason("javelin-safety", "More severe adverse events than with supportive care alone.")],
    conflictsWith: ["uro-nivolumab-gc", "uro-ev-pembrolizumab"],
  },
];

export const decisions: DecisionModelInput[] = [{
  id: "urothelial-treatment-decision", situation: uro, options,
  title: "Selected trial evidence around cystectomy and for initial treatment or maintenance in advanced urothelial cancer",
}];
