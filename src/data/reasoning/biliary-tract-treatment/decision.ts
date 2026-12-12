import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { biliary, ductOrGallbladder, fgfr, first, gemcis, high, idh, second } from "./situations";

const reason = (claim: string, summary: string) => ({ claim: "btc-" + claim, summary });
const directGap = reason("indirect-choice", "The trials cannot rank the two checkpoint inhibitors.");
const durva = "btc-durvalumab-gemcis";
const pembro = "btc-pembrolizumab-gemcis";

export const decisions: DecisionModelInput[] = [{
  id: "biliary-tract-treatment-decision", situation: biliary,
  title: "Trial evidence for first and later treatment of unresectable or metastatic biliary tract cancer",
  options: [
    {
      id: "btc-gemcis", label: "First-line gemcitabine and cisplatin", appliesTo: gemcis,
      intervention: arms.abc02.intervention, conflictsWith: [durva, pembro],
      argumentsFor: [reason("abc02-os", "Longer survival compared with gemcitabine alone.")],
    },
    {
      id: durva, label: "Durvalumab with gemcitabine and cisplatin, then durvalumab", appliesTo: ductOrGallbladder(first),
      intervention: arms.topaz.intervention, conflictsWith: ["btc-gemcis", pembro], uncertainties: ["btc-no-head-to-head"],
      argumentsFor: [reason("topaz-os", "Longer survival than with placebo plus chemotherapy.")],
      argumentsAgainst: [reason("topaz-safety", "Severe adverse events were common in both arms."), directGap],
    },
    {
      id: pembro, label: "Pembrolizumab with gemcitabine and cisplatin", appliesTo: ductOrGallbladder(first),
      intervention: arms.keynote.intervention, conflictsWith: ["btc-gemcis", durva], uncertainties: ["btc-no-head-to-head"],
      argumentsFor: [reason("keynote-os", "Longer survival than with placebo plus chemotherapy.")],
      argumentsAgainst: [reason("keynote-safety", "Severe treatment-related events were common in both arms."), directGap],
    },
    {
      id: "btc-folfox", label: "Second-line modified FOLFOX with active symptom control", appliesTo: second,
      intervention: arms.abc06.intervention, requiresPrior: ["gemcitabine", "cisplatin"],
      argumentsFor: [reason("abc06-os", "Longer survival compared with active symptom control alone.")],
      argumentsAgainst: [reason("abc06-safety", "More severe adverse events, including deaths related to chemotherapy.")],
    },
    {
      id: "btc-ivosidenib", label: "Ivosidenib for IDH1-mutant cholangiocarcinoma after chemotherapy", appliesTo: idh,
      intervention: arms.claridhy.intervention,
      argumentsFor: [reason("claridhy-pfs", "Longer time alive without progression.")],
      argumentsAgainst: [reason("claridhy-os", "Uncertain survival benefit even after modelling crossover."),
        reason("claridhy-safety", "Serious adverse events occurred in both groups.")],
    },
    {
      id: "btc-pemigatinib", label: "Pemigatinib after progression with an FGFR2 fusion or rearrangement", appliesTo: fgfr,
      intervention: arms.fight.intervention,
      argumentsFor: [reason("fight-orr", "Some tumours shrank in a single-arm trial. Comparative benefit is unknown.")],
      argumentsAgainst: [reason("fight-stop", "Some people stopped treatment because of adverse events."),
        reason("fight-os", "Survival was measured without a chemotherapy control."),
        reason("us-label-pemigatinib", "The US approval is accelerated, based on response rate and duration of response.")],
    },
    {
      id: "btc-zanidatamab", label: "Zanidatamab for HER2-amplified IHC 3+ disease after gemcitabine", appliesTo: ductOrGallbladder(high),
      intervention: arms.herizon.intervention, requiresPrior: ["gemcitabine"],
      argumentsFor: [reason("herizon-high-orr", "Confirmed responses in the strongly staining subgroup of a single-arm trial.")],
      argumentsAgainst: [reason("herizon-orr", "The broader response cohort includes this subgroup and provides no independent control."),
        reason("herizon-high-os", "Survival in this subgroup cannot establish a treatment effect."),
        reason("herizon-safety", "Treatment-related events were common in the broader cohort."),
        reason("us-label-zanidatamab", "The US approval is accelerated, based on response rate and duration of response.")],
    },
  ],
}];
