import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import {
  afterBev, brcaRelapse, frHigh, her2High, ovarian, parpNaive, rechallenge, resistant, sensitive,
} from "./situations";

const reason = (claim: string, summary: string) => ({ claim: "ovrec-" + claim, summary });
const mirvetuximab = "ovrec-mirvetuximab-soravtansine";
const bevacizumabChemo = "ovrec-bevacizumab-with-chemotherapy";
const relacorilant = "ovrec-relacorilant-nab-paclitaxel";
const trastuzumab = "ovrec-trastuzumab-deruxtecan";
const bevacizumabPlatinum = "ovrec-bevacizumab-with-platinum";
const surgeryOption = "ovrec-secondary-cytoreductive-surgery";
const parp = "ovrec-parp-maintenance";
const rechallengeOption = "ovrec-olaparib-retreatment";
const rucaparib = "ovrec-rucaparib-brca-relapse";
const indirect = reason("indirect-resistant-folate", "The separate trials cannot rank the two treatments.");
const surrogate = reason("parp-progression-vs-survival", "Survival gains were smaller or were not shown.");

export const decisions: DecisionModelInput[] = [{
  id: "ovarian-recurrent-decision", title: "Trial evidence for recurrent and platinum-resistant ovarian cancer", situation: ovarian,
  options: [
    {
      id: mirvetuximab, label: "Mirvetuximab soravtansine for folate receptor alpha-high platinum-resistant disease",
      appliesTo: frHigh, intervention: arms.mirasol.intervention, conflictsWith: [relacorilant, bevacizumabChemo],
      uncertainties: ["ovrec-no-mirv-vs-relacorilant", "ovrec-no-adc-sequencing"],
      argumentsFor: [reason("mirasol-os", "Longer survival than investigator-choice chemotherapy."),
        reason("mirasol-pfs", "Longer time alive without progression by investigator assessment."),
        reason("mirasol-grade3", "Fewer severe adverse events than chemotherapy.")],
      argumentsAgainst: [reason("mirasol-prior-bev-os", "In people who had received bevacizumab, the exploratory analysis favoured mirvetuximab but left the survival benefit uncertain."),
        reason("mirasol-ocular", "Ocular adverse events were common."), indirect],
    },
    {
      id: bevacizumabChemo, label: "Bevacizumab with single-agent chemotherapy for platinum-resistant disease",
      appliesTo: resistant, intervention: arms.aurelia.intervention, conflictsWith: [mirvetuximab, relacorilant],
      // AURELIA (corpus trial record, src/data/trials-soc-wave.ts): "the investigator's single-agent chemotherapy
      // (weekly paclitaxel, pegylated liposomal doxorubicin or topotecan) with or without bevacizumab".
      coAdministered: [["paclitaxel"], ["pegylated-liposomal-doxorubicin"], ["topotecan"]],
      argumentsFor: [reason("aurelia-pfs", "Longer time alive without progression."),
        reason("aurelia-orr", "More objective responses.")],
      argumentsAgainst: [reason("aurelia-os", "The survival difference did not reach statistical significance."),
        reason("aurelia-gi-perforation", "Gastrointestinal perforation occurred.")],
    },
    {
      id: relacorilant, label: "Relacorilant with nab-paclitaxel for platinum-resistant disease after bevacizumab",
      appliesTo: afterBev, intervention: arms.rosella.intervention, conflictsWith: [mirvetuximab, bevacizumabChemo],
      requiresPrior: ["bevacizumab"], uncertainties: ["ovrec-no-mirv-vs-relacorilant"],
      argumentsFor: [reason("rosella-os", "Longer survival than nab-paclitaxel alone."),
        reason("rosella-pfs", "Longer time alive without progression by independent review.")],
      argumentsAgainst: [reason("rosella-neutropenia", "Neutropenia was common."), indirect],
    },
    {
      id: trastuzumab, label: "Trastuzumab deruxtecan for HER2-expressing ovarian cancer",
      appliesTo: her2High, intervention: arms.trastuzumabDeruxtecan.intervention,
      uncertainties: ["ovrec-no-adc-sequencing"],
      argumentsFor: [reason("dpt02-ovarian-ihc3-orr", "Responses were reported in a small centrally tested subgroup."),
        reason("dpt02-ovarian-orr", "Responses were reported in the ovarian cohort without a control group.")],
      argumentsAgainst: [reason("dpt02-ild", "Interstitial lung disease occurred."),
        reason("dpt02-gyn-ild", "Interstitial lung disease occurred, including a fatal event.")],
    },
    {
      id: bevacizumabPlatinum, label: "Bevacizumab with platinum-based chemotherapy for platinum-sensitive relapse",
      appliesTo: sensitive, intervention: arms.gog213Bev.intervention,
      // The two trials it cites: OCEANS gave gemcitabine and carboplatin (its arms in ./bindings.ts); GOG-0213
      // "randomised 674 women to paclitaxel and carboplatin with or without bevacizumab" (src/data/spikes/ovarian-recurrent-papers.ts).
      coAdministered: [["carboplatin", "gemcitabine"], ["carboplatin", "paclitaxel"]],
      argumentsFor: [reason("oceans-pfs", "Longer time alive without progression."),
        reason("oceans-orr", "More objective responses.")],
      argumentsAgainst: [reason("oceans-os", "No survival difference was shown."),
        reason("gog213-bev-os", "The survival difference did not clearly exceed chance."),
        reason("gog213-bev-hypertension", "Severe hypertension was more frequent.")],
    },
    {
      id: surgeryOption, label: "Secondary cytoreductive surgery before chemotherapy for platinum-sensitive relapse",
      appliesTo: sensitive, intervention: arms.surgery.intervention,
      // SOC-1 (PMID 33705695) used carboplatin with either taxane. GOG-0213 (NCT00565851,
      // protocol section 5) also allowed gemcitabine in place of paclitaxel.
      coAdministered: [["carboplatin", "paclitaxel"], ["carboplatin", "docetaxel"], ["carboplatin", "gemcitabine"]],
      argumentsFor: [reason("desktop3-os", "Longer survival in people selected by a positive AGO score."),
        reason("soc1-pfs", "A further randomised trial found longer time without progression.")],
      argumentsAgainst: [reason("gog213-surgery-os", "A second randomised trial showed no survival benefit."),
        reason("soc1-os", "The further trial's interim survival result did not show a difference."),
        reason("surgery-conflict", "The trials disagree on survival.")],
    },
    {
      id: parp, label: "PARP inhibitor maintenance after platinum response in PARP inhibitor-naive disease",
      appliesTo: parpNaive, intervention: [{ kind: "strategy", id: "parp-inhibitor-maintenance" }],
      argumentsFor: [reason("solo2-pfs", "Longer time alive without progression."),
        reason("ariel3-pfs", "Longer time alive without progression in the whole population.")],
      argumentsAgainst: [reason("solo2-os", "The survival difference did not reach statistical significance."),
        reason("nova-os-nongbrca", "No survival difference in the cohort without a germline BRCA mutation."),
        reason("ariel3-grade3", "Severe adverse events were more frequent."), surrogate],
    },
    {
      id: rechallengeOption, label: "Olaparib retreatment after an earlier PARP inhibitor",
      appliesTo: rechallenge, intervention: arms.olaparib.intervention,
      uncertainties: ["ovrec-no-parp-rechallenge-os"],
      argumentsFor: [reason("oreo-pfs-nonbrca", "Longer time alive without progression in the non-BRCA-mutated cohort."),
        reason("oreo-pfs-brca", "Longer time alive without progression in the BRCA-mutated cohort.")],
    },
    {
      id: rucaparib, label: "Rucaparib for relapsed BRCA-mutated ovarian cancer after chemotherapy",
      appliesTo: brcaRelapse, intervention: arms.ariel4.intervention,
      argumentsFor: [reason("ariel4-pfs", "Longer time alive without progression than chemotherapy.")],
      argumentsAgainst: [reason("ariel4-os", "Survival was shorter than with chemotherapy, with crossover in the chemotherapy group.")],
    },
  ],
}];
