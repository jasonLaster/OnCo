import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { esr1, first, later, low, metastatic, pathway, pik3ca, ultralow } from "./situations";

const arg = (id: string, summary: string) => ({ claim: "mhrpos-" + id, summary });
const inhibitors = ["ribociclib", "abemaciclib", "palbociclib"] as const;

// Conflicts describe alternatives at this decision point. They do not ban use at a later assessment.
function alternatives(options: DecisionOptionInput[]): DecisionOptionInput[] {
  return options.map(o => ({ ...o, conflictsWith: options.filter(x => x.id !== o.id).map(x => x.id) }));
}

const initial = alternatives([
  {
    id: "mhrpos-first-ribociclib", label: "Ribociclib plus letrozole", appliesTo: first, intervention: ["ribociclib", "letrozole"],
    argumentsFor: [arg("ribociclib-os", "MONALEESA-2 showed longer overall survival with ribociclib.")],
  },
  {
    id: "mhrpos-first-abemaciclib", label: "Abemaciclib plus letrozole", appliesTo: first, intervention: ["abemaciclib", "letrozole"],
    argumentsFor: [arg("abemaciclib-pfs", "MONARCH 3 delayed progression on a backbone of letrozole or anastrozole.")],
    argumentsAgainst: [arg("abemaciclib-os", "The final survival difference remained uncertain.")],
  },
  {
    id: "mhrpos-first-palbociclib", label: "Palbociclib plus letrozole", appliesTo: first, intervention: ["palbociclib", "letrozole"],
    argumentsFor: [arg("palbociclib-pfs", "PALOMA-2 showed longer progression-free survival.")],
    argumentsAgainst: [arg("palbociclib-os", "The trial did not establish a survival gain and follow-up was incomplete.")],
  },
]);

// requiresPrior is conjunctive and takes actual drug ids. Instantiate one path per prior inhibitor,
// with letrozole as the example aromatase inhibitor. These histories are narrower than trial entry.
const endocrine: DecisionOptionInput[] = [
  {
    id: "mhrpos-elacestrant", label: "Elacestrant for ER-positive, ESR1-mutated disease", appliesTo: esr1, intervention: ["elacestrant"],
    argumentsFor: [arg("elacestrant-pfs", "EMERALD compared elacestrant with endocrine monotherapy after CDK4/6 treatment.")],
    argumentsAgainst: [arg("emerald-survival", "The interim EMERALD analysis did not establish an overall survival gain.")],
    uncertainties: ["mhrpos-no-dual-comparison"],
  },
  {
    id: "mhrpos-capivasertib", label: "Capivasertib plus fulvestrant", appliesTo: pathway, intervention: ["capivasertib", "fulvestrant"],
    argumentsFor: [
      arg("capivasertib-pfs", "The altered group included patients with and without previous CDK4/6 treatment."),
      { claim: "p09-br-faktion-expanded-positive-os-adjusted-claim", summary: "Phase 2 FAKTION also reported longer overall survival with capivasertib plus fulvestrant in pathway-altered disease before routine CDK4/6 inhibition." },
      { claim: "p155-cap-altered-os-claim", summary: "In the pathway-altered group, CAPItello-291 has reported only an early, interim survival estimate. Its interval includes no effect, so it cannot show that people live longer." },
    ],
    uncertainties: ["mhrpos-no-dual-comparison"],
  },
  {
    id: "mhrpos-alpelisib", label: "Alpelisib plus fulvestrant", appliesTo: pik3ca, intervention: ["alpelisib", "fulvestrant"],
    argumentsFor: [arg("alpelisib-pfs", "SOLAR-1 showed delayed progression in PIK3CA-mutated disease. The size of the effect after CDK4/6 treatment remains uncertain.")],
    argumentsAgainst: [arg("alpelisib-os", "Overall survival did not meet the trial’s significance boundary.")],
  },
  {
    id: "mhrpos-postmonarch", label: "Abemaciclib plus fulvestrant immediately after progression", appliesTo: later, intervention: ["abemaciclib", "fulvestrant"],
    argumentsFor: [arg("switch-pfs", "Progression was delayed. Few participants had already received abemaciclib.")],
    argumentsAgainst: [arg("switch-os", "The final analysis did not establish longer survival.")],
  },
];

const afterCdk = (option: DecisionOptionInput, prior: string): DecisionOptionInput => ({
  ...option, id: option.id + "-after-" + prior, label: option.label + " after " + prior + " and letrozole",
  requiresPrior: [prior, "letrozole", ...option.requiresPrior ?? []],
});

const lung = arg("tdxd-ild", "Lung inflammation in DESTINY-Breast06 included fatal events.");
const order = "mhrpos-no-adc-order";
// Drug presence cannot encode negative history, progression timing or regimen counts. The labels
// specify the remaining checks. Paclitaxel and capecitabine illustrate separate prior regimens.
const conjugates = alternatives([
  {
    id: "mhrpos-tdxd-low", label: "Trastuzumab deruxtecan after endocrine progression, before metastatic chemotherapy (HER2-low)",
    appliesTo: low, intervention: ["trastuzumab-deruxtecan"], requiresPrior: ["letrozole"],
    argumentsFor: [
      arg("tdxd-low-before-chemo", "DESTINY-Breast06 delayed progression in the primary HER2-low population."),
      arg("tdxd-low-os", "The survival gain in DESTINY-Breast04 came after chemotherapy and cannot establish a gain before it."),
    ],
    argumentsAgainst: [lung], uncertainties: [order],
  },
  {
    id: "mhrpos-tdxd-ultralow", label: "Trastuzumab deruxtecan after endocrine progression, before metastatic chemotherapy (HER2-ultralow)",
    appliesTo: ultralow, intervention: ["trastuzumab-deruxtecan"], requiresPrior: ["letrozole"],
    argumentsFor: [arg("tdxd-ultralow-before-chemo", "The exploratory estimate favoured treatment but included no difference.")],
    argumentsAgainst: [lung],
  },
  {
    id: "mhrpos-tdxd-after-chemo", label: "Trastuzumab deruxtecan after one or two chemotherapy lines including paclitaxel",
    appliesTo: low, intervention: ["trastuzumab-deruxtecan"], requiresPrior: ["letrozole", "paclitaxel"],
    argumentsFor: [arg("tdxd-low-after-chemo", "DESTINY-Breast04 delayed progression in the HR-positive cohort."), arg("tdxd-low-os", "The survival gain persisted at longer follow-up.")],
    uncertainties: [order],
  },
  ...inhibitors.map(prior => afterCdk({
    id: "mhrpos-sg", label: "Sacituzumab govitecan following two to four metastatic chemotherapy regimens including paclitaxel and capecitabine",
    appliesTo: later, intervention: ["sacituzumab-govitecan"], requiresPrior: ["paclitaxel", "capecitabine"],
    argumentsFor: [arg("sg-pfs", "TROPiCS-02 delayed progression after extensive chemotherapy."), arg("sg-os", "Overall survival improved against single-agent chemotherapy.")],
    argumentsAgainst: [arg("sg-neutropenia", "Severe neutropenia was more frequent.")],
    uncertainties: [order, "mhrpos-no-sg-predictor"],
  }, prior)),
]);

// validatePlan evaluates a single situation. At progression, pass the new phase and the drugs
// already given as priorDrugs. Changing phase inside one call is not supported.
export const decisions: DecisionModelInput[] = [{
  id: "metastatic-hrpos-sequencing-decision",
  title: "Treatment choices at successive lines of HR-positive, HER2-negative metastatic breast cancer on example treatment histories",
  situation: metastatic,
  options: [...initial, ...inhibitors.flatMap(prior => alternatives(endocrine.map(o => afterCdk(o, prior)))), ...conjugates],
}];
