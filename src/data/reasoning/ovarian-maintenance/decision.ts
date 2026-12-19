import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { afterBev, prima, response, solo, withHrd, withMutation } from "./situations";

// Evidence for discussion, not a prescribing rule. PRIMA's repair-proficient
// estimates remain in the graph, outside the HRD-positive niraparib option.
const options: DecisionOptionInput[] = [
  {
    id: "ovarian-olaparib", label: "Olaparib alone after platinum without bevacizumab",
    appliesTo: solo, intervention: ["olaparib"],
    argumentsFor: [
      { claim: "ovarian-solo-pfs", summary: "Longer time without progression in BRCA-mutated disease." },
      { claim: "ovarian-solo-os", summary: "Seven-year survival favoured olaparib but missed the prespecified statistical threshold." },
    ],
    argumentsAgainst: [{ claim: "ovarian-solo-safety", summary: "More severe adverse events and rare marrow disorders." }],
    uncertainties: ["ovarian-no-head-to-head", "ovarian-no-add-bev-to-ola", "ovarian-no-shorter-ola"],
  },
  {
    id: "ovarian-combination", label: "Add olaparib to continuing bevacizumab",
    appliesTo: [withHrd(afterBev), withMutation(afterBev)], intervention: ["olaparib", "bevacizumab"], requiresPrior: ["bevacizumab"],
    argumentsFor: [
      { claim: "ovarian-paola-pfs-hrd", summary: "Longer time without progression in HRD-positive tumours." },
      { claim: "ovarian-paola-os-brca", summary: "The exploratory survival result also favoured the combination in the subgroup with a tumour BRCA mutation." },
      { claim: "ovarian-paola-os-hrd", summary: "Survival favoured the combination in the exploratory HRD-positive analysis." },
    ],
    argumentsAgainst: [
      { claim: "ovarian-paola-os", summary: "No clear survival gain across the whole trial." },
      { claim: "ovarian-paola-os-wt", summary: "For HRD-positive tumours without a BRCA mutation the survival interval includes no effect." },
      { claim: "ovarian-paola-marrow", summary: "Rare marrow events in both arms, including aplastic anaemia." },
    ],
    uncertainties: ["ovarian-no-add-bev-to-ola", "ovarian-no-shorter-ola"],
  },
  {
    id: "ovarian-niraparib", label: "Niraparib alone in higher-risk HRD-positive disease",
    appliesTo: prima(withHrd(response)), intervention: ["niraparib"],
    argumentsFor: [{ claim: "ovarian-prima-pfs-hrd", summary: "PRIMA showed longer progression-free survival in HRD-positive disease." }],
    argumentsAgainst: [
      { claim: "ovarian-prima-pfs-without-os", summary: "Longer time without progression did not establish longer life." },
      { claim: "ovarian-prima-os", summary: "Final follow-up found no survival gain in PRIMA overall." },
      { claim: "ovarian-prima-os-hrd", summary: "Formal survival testing stopped before the HRD-positive group." },
      { claim: "report-prime-os", summary: "In PRIME, overall survival remained immature and inconclusive with niraparib versus placebo." },
      { claim: "ovarian-prima-safety", summary: "More grade 3 or higher events and rare marrow disorders." },
    ],
    uncertainties: ["ovarian-no-head-to-head", "ovarian-no-bev-with-niraparib"],
  },
  {
    // ATHENA-MONO (PMID 35658487) allowed bevacizumab during chemotherapy only, never as maintenance. The model
    // reads "given" as bevacizumab that may continue, so the option is kept to people who had none.
    id: "ovarian-rucaparib", label: "Rucaparib alone after platinum without bevacizumab",
    appliesTo: { ...response, firstLineBevacizumab: ["not-given"] }, intervention: ["rucaparib"],
    argumentsFor: [
      { claim: "ovarian-athena-mono-pfs", summary: "ATHENA-MONO showed longer progression-free survival than placebo, whether or not the tumour was HRD-positive." },
    ],
    argumentsAgainst: [
      { claim: "ovarian-athena-mono-os-immature", summary: "Overall survival could not be tested at the time of the report." },
      { claim: "ovarian-athena-mono-safety", summary: "More severe side effects than placebo and rare marrow disorders." },
    ],
    uncertainties: ["ovarian-no-head-to-head"],
  },
  {
    id: "ovarian-bevacizumab", label: "Continue bevacizumab alone",
    appliesTo: afterBev, intervention: ["bevacizumab"], requiresPrior: ["bevacizumab"],
    argumentsFor: [
      { claim: "ovarian-bev-pfs", summary: "The whole strategy delayed progression. The maintenance component was not isolated." },
      { claim: "ovarian-bev-high-risk", summary: "Mean survival over five years was longer in the exploratory high-risk subgroup of ICON7." },
    ],
    argumentsAgainst: [
      { claim: "ovarian-bev-os", summary: "No clear survival advantage overall." },
      { claim: "p546-38872480-os-hr-claim", summary: "Overall survival was also immature in the YO40268 bridging trial in China, with too few deaths to draw conclusions." },
      { claim: "ovarian-bev-safety", summary: "More people needed treatment for high blood pressure." },
    ],
  },
  {
    id: "ovarian-observation", label: "No active maintenance after platinum without bevacizumab",
    appliesTo: { ...response, firstLineBevacizumab: ["not-given"] },
    argumentsFor: [{ claim: "ovarian-prima-safety", summary: "Fewer severe events on placebo in high-risk PRIMA patients." }],
    argumentsAgainst: [{ claim: "ovarian-prima-pfs", summary: "Earlier progression on placebo in PRIMA's high-risk population." }],
  },
];

export const decisions: DecisionModelInput[] = [{
  id: "ovarian-maintenance-decision",
  title: "First-line maintenance after response to platinum in stage III or IV high-grade ovarian cancer",
  situation: response,
  options: options.map(option => ({ ...option, conflictsWith: options.filter(o => o.id !== option.id).map(o => o.id) })),
}];
