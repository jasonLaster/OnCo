import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { basket, consolidation, first, later, limitedMri, maintenance, mriPci, sclc, secondFit, thoracic } from "./situations";

const reason = (claim: string, summary: string) => ({ claim: "sclc-" + claim, summary });
const onceDaily = "sclc-thoracic-once-daily";
const twiceDaily = "sclc-thoracic-twice-daily";
const atezo = "sclc-atezolizumab-induction";
const durva = "sclc-durvalumab-induction";
const imforte = "sclc-lurbinectedin-maintenance";
const atezoMaintenance = "sclc-atezolizumab-maintenance";
const esPci = "sclc-extensive-pci-with-mri";
const esMri = "sclc-extensive-mri";
const lsPci = "sclc-limited-pci-with-mri";
const lsMri = "sclc-limited-mri";
const tarlatamab = "sclc-tarlatamab";
const chemotherapy = "sclc-investigator-choice-chemotherapy";
const indirect = reason("indirect-first-line", "The separate trials cannot rank the combinations.");
const h2h = ["sclc-no-head-to-head"];
const limitedGap = ["sclc-limited-pci-survival-gap"];

export const decisions: DecisionModelInput[] = [{
  id: "sclc-treatment-decision", title: "Trial evidence for treatment of small-cell lung cancer", situation: sclc,
  options: [
    {
      id: twiceDaily, label: "Twice-daily thoracic radiotherapy with concurrent cisplatin and etoposide",
      appliesTo: thoracic, intervention: arms.convert.comparator, conflictsWith: [onceDaily],
      argumentsFor: [reason("convert-os", "The trial did not show a survival advantage for the once-daily regimen.")],
    },
    {
      id: onceDaily, label: "Once-daily thoracic radiotherapy with concurrent cisplatin and etoposide",
      appliesTo: thoracic, intervention: arms.convert.intervention, conflictsWith: [twiceDaily],
      argumentsAgainst: [reason("convert-os", "The superiority trial leaves equivalence uncertain.")],
    },
    {
      id: "sclc-durvalumab-consolidation", label: "Durvalumab consolidation after concurrent chemoradiotherapy",
      appliesTo: consolidation, intervention: arms.adriatic.intervention,
      argumentsFor: [reason("adriatic-os", "Longer survival after chemoradiotherapy."),
        reason("adriatic-pfs", "Longer time alive without progression.")],
      argumentsAgainst: [reason("adriatic-pneumonitis", "Severe pneumonitis occurred in both arms."),
        reason("adriatic-stop", "More people stopped durvalumab because of adverse events.")],
    },
    {
      id: atezo, label: "Atezolizumab with carboplatin and etoposide, then atezolizumab",
      appliesTo: first, intervention: arms.impower.intervention, conflictsWith: [durva], uncertainties: h2h,
      argumentsFor: [reason("impower-os", "Longer survival versus the placebo and chemotherapy regimen."),
        reason("impower-pfs", "Longer time alive without progression.")], argumentsAgainst: [indirect],
    },
    {
      id: durva, label: "Durvalumab with platinum and etoposide, then durvalumab",
      appliesTo: first, intervention: arms.caspian.intervention, conflictsWith: [atezo], uncertainties: h2h,
      // CASPIAN (ClinicalTrials.gov NCT03043872, arm 2). Etoposide is already in the intervention.
      coAdministered: [["carboplatin"], ["cisplatin"]],
      argumentsFor: [reason("caspian-os", "Longer survival versus chemotherapy alone.")],
      argumentsAgainst: [reason("caspian-severe-ae", "Severe adverse events were common in both arms."), indirect],
    },
    {
      id: imforte, label: "Lurbinectedin plus atezolizumab after atezolizumab-based induction",
      appliesTo: maintenance, intervention: arms.imforte.intervention, conflictsWith: [atezoMaintenance],
      requiresPrior: ["atezolizumab", "carboplatin", "etoposide"],
      argumentsFor: [reason("imforte-os", "Longer survival from randomisation into maintenance."),
        reason("imforte-pfs", "Longer time alive without progression in the maintenance comparison.")],
      argumentsAgainst: [reason("imforte-severe-ae", "Severe adverse events were more frequent with the combination.")],
    },
    {
      id: atezoMaintenance, label: "Atezolizumab alone after atezolizumab-based induction",
      appliesTo: maintenance, intervention: arms.imforte.comparator, conflictsWith: [imforte],
      requiresPrior: ["atezolizumab", "carboplatin", "etoposide"],
      argumentsFor: [reason("imforte-severe-ae", "Severe adverse events were less frequent with atezolizumab alone.")],
      argumentsAgainst: [reason("imforte-os", "Survival was shorter with atezolizumab alone in the maintenance comparison.")],
    },
    {
      id: esPci, label: "Prophylactic cranial irradiation with scheduled brain MRI after extensive-stage response",
      appliesTo: mriPci, intervention: arms.takahashi.intervention, conflictsWith: [esMri],
      argumentsFor: [reason("slotman-brain", "Irradiation reduced symptomatic brain metastases in a trial that used scans only when symptoms appeared."),
        reason("slotman-os", "Survival also favoured irradiation in that trial with symptom-triggered scans."),
        reason("auperin-os", "Older trials found a survival benefit in complete remission. They do not establish a benefit over scheduled MRI.")],
      argumentsAgainst: [reason("slotman-cognition", "The earlier trial could not rule out harm to memory. Fewer than half completed the questionnaire at nine months."),
        reason("takahashi-os", "Adding prophylactic cranial irradiation did not prolong survival with scheduled MRI."),
        reason("mri-context", "The earlier survival result came from a different imaging strategy.")],
    },
    {
      id: esMri, label: "Scheduled brain MRI alone after extensive-stage response",
      appliesTo: mriPci, intervention: arms.takahashi.comparator, conflictsWith: [esPci],
      argumentsFor: [reason("takahashi-os", "Adding prophylactic cranial irradiation failed to improve survival when both groups had MRI follow-up."),
        reason("slotman-cognition", "MRI alone avoids irradiation, whose effects on memory remained uncertain in the earlier trial.")],
      argumentsAgainst: [reason("slotman-brain", "Without irradiation, more people developed symptomatic brain metastases in the earlier trial. Its control group did not have scheduled MRI.")],
    },
    {
      id: lsPci, label: "Prophylactic cranial irradiation with scheduled brain MRI after limited-stage treatment",
      appliesTo: limitedMri, intervention: arms.takahashi.intervention, conflictsWith: [lsMri], uncertainties: limitedGap,
      argumentsFor: [reason("auperin-os", "Older trials found a survival benefit from brain irradiation in complete remission. They did not compare it with scheduled MRI.")],
    },
    {
      id: lsMri, label: "Scheduled brain MRI alone after limited-stage treatment",
      appliesTo: limitedMri, intervention: arms.takahashi.comparator, conflictsWith: [lsPci], uncertainties: limitedGap,
      argumentsAgainst: [reason("auperin-os", "Omitting irradiation may forgo a survival benefit seen in complete remission. Whether MRI surveillance preserves that benefit remains uncertain.")],
    },
    {
      id: tarlatamab, label: "Tarlatamab after progression on first-line platinum chemotherapy",
      appliesTo: secondFit, intervention: arms.dellphi304.intervention, conflictsWith: [chemotherapy, "sclc-lurbinectedin-relapse-evidence"],
      argumentsFor: [reason("dellphi304-os", "Longer survival against investigator-choice chemotherapy."),
        reason("dellphi304-severe-ae", "Fewer severe adverse events overall in the randomised trial.")],
      argumentsAgainst: [reason("dellphi304-crs", "Cytokine release syndrome is common."),
        reason("dellphi304-icans", "Immune effector cell-associated neurotoxicity included a fatal event.")],
    },
    {
      id: "sclc-tarlatamab-later-line-evidence", label: "Tarlatamab evidence after multiple prior regimens",
      appliesTo: later, intervention: arms.dellphi301.intervention,
      argumentsFor: [reason("dellphi301-response", "The early study measured tumour responses without a chemotherapy control.")],
      argumentsAgainst: [reason("dellphi301-crs", "Cytokine release syndrome is common."),
        reason("dellphi301-icans", "Immune effector cell-associated neurotoxicity and related events can occur.")],
    },
    {
      id: chemotherapy, label: "Investigator-choice chemotherapy used in the tarlatamab trial",
      appliesTo: secondFit, intervention: arms.dellphi304.comparator, conflictsWith: [tarlatamab],
      // DeLLphi-304 (ClinicalTrials.gov NCT05740566, standard of care). Choose one single agent.
      coAdministered: [["lurbinectedin"], ["topotecan"], ["amrubicin"]],
      argumentsAgainst: [reason("dellphi304-os", "The pooled chemotherapy group had shorter survival than the tarlatamab group."),
        reason("dellphi304-stop", "Adverse events led to more treatment discontinuations in the chemotherapy group.")],
    },
    {
      id: "sclc-lurbinectedin-relapse-evidence", label: "Historical evidence for single-agent lurbinectedin after relapse",
      appliesTo: basket, intervention: arms.basket.intervention, conflictsWith: [tarlatamab],
      argumentsFor: [reason("basket-response", "The single-arm basket study showed tumour responses.")],
      argumentsAgainst: [reason("basket-neutropenia", "Severe neutropenia was common."),
        reason("us-relapse-withdrawn", "The FDA withdrew this single-agent indication. US maintenance treatment with atezolizumab is a separate use.")],
    },
  ],
}];
