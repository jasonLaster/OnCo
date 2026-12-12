import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { comparisonGap } from "./claims-absence";
import { meso } from "./cohorts";
import { afterInduction, beatEpi, beatNon, epi, first, maps, mars, non, pleural, relapse, untreated } from "./situations";

export const decisionId = "pleural-mesothelioma-decision";
const reason = (id: string, summary: string) => ({ claim: meso(id), summary });
const uncertainties = [comparisonGap.id];
// IND.227 (PubMed 37931632, Methods) and PrE0505 (ClinicalTrials.gov NCT02899195, durvalumab arm).
// Both give pemetrexed (already named). PrE0505 permits carboplatin substitution for renal impairment or toxicity.
const platinumChoices = [["cisplatin"], ["carboplatin"]];
// MARS 2 (PMID 38740044, Procedures) used local standard care, e.g. platinum plus pemetrexed,
// in a course split by randomisation. Model the platinum alternatives for safety as in the
// ASCO substitution recommendation in this slice, without assuming that everyone received cisplatin.
const marsBackbones = platinumChoices.map(platinum => [...platinum, "pemetrexed"]);
const choice = reason("first-line-choice", "The two immunotherapy approaches have no direct comparison. Cell type and side effects matter when choosing between them.");
const chemotherapyLimits = [
  reason("cm-os", "In people with performance status 0 or 1, nivolumab and ipilimumab improved survival over platinum and pemetrexed."),
  reason("kn-os", "Adding pembrolizumab to chemotherapy also improved survival in a separate trial in people with performance status 0 or 1."),
];

export const decisions: DecisionModelInput[] = [{
  id: decisionId,
  title: "Treatment evidence for pleural mesothelioma by cell type and stage of care",
  situation: pleural,
  options: [
    {
      id: meso("dual-non"), label: "Nivolumab and ipilimumab for non-epithelioid disease",
      appliesTo: non, intervention: arms.cm.intervention, uncertainties,
      argumentsFor: [reason("cm-non", "The survival difference versus chemotherapy was largest for sarcomatoid and biphasic tumours considered together."),
        reason("cm-histology", "Differences in survival on chemotherapy may help explain the contrast between cell types."),
        reason("cm-os", "The survival advantage persisted in the full trial population."), choice],
      argumentsAgainst: [reason("cm-stop", "Side effects led some people to stop both medicines.")],
    },
    {
      id: meso("dual-epi"), label: "Nivolumab and ipilimumab for epithelioid disease",
      appliesTo: epi, intervention: arms.cm.intervention, uncertainties,
      argumentsFor: [reason("cm-os", "The full trial showed longer survival than with chemotherapy."), choice],
      argumentsAgainst: [reason("cm-epi", "The smaller difference in epithelioid disease could reflect chance."),
        reason("cm-ae", "Both treatments caused severe side effects.")],
    },
    {
      id: meso("pembro-non"), label: "Pembrolizumab with platinum and pemetrexed for non-epithelioid disease",
      appliesTo: non, intervention: arms.kn.intervention, uncertainties,
      coAdministered: platinumChoices,
      argumentsFor: [reason("kn-os", "Adding pembrolizumab improved survival overall."),
        reason("kn-non", "The exploratory result in this cell type favoured adding pembrolizumab."), choice],
      argumentsAgainst: [reason("kn-ae", "Severe treatment-related side effects increased.")],
    },
    {
      id: meso("pembro-epi"), label: "Pembrolizumab with platinum and pemetrexed for epithelioid disease",
      appliesTo: epi, intervention: arms.kn.intervention, uncertainties,
      coAdministered: platinumChoices,
      argumentsFor: [reason("kn-os", "Adding pembrolizumab prolonged survival across the trial population."), choice],
      argumentsAgainst: [reason("kn-epi", "The epithelioid subgroup alone left the benefit uncertain."),
        reason("kn-admit", "More people needed hospital care for serious side effects."),
        reason("reg-eu-pembrolizumab", "In the EU, this combination is approved only for non-epithelioid disease, so the approval does not cover this cell type.")],
    },
    {
      id: meso("cisplatin-pemetrexed"), label: "Cisplatin and pemetrexed as first chemotherapy",
      appliesTo: untreated, intervention: arms.vog.intervention,
      argumentsFor: [reason("vog-os", "People lived longer than with cisplatin alone."),
        reason("vog-ttp", "The cancer also took longer to grow.")],
      argumentsAgainst: chemotherapyLimits,
    },
    {
      id: meso("carboplatin-pemetrexed"), label: "Carboplatin and pemetrexed if cisplatin is unsuitable",
      appliesTo: untreated, intervention: ["carboplatin", "pemetrexed"],
      argumentsFor: [reason("carboplatin-substitution", "ASCO lists carboplatin as a substitute if you may have trouble tolerating cisplatin. Your team still needs to check whether you can receive pemetrexed.")],
      argumentsAgainst: chemotherapyLimits,
    },
    {
      id: meso("bevacizumab"), label: "Add bevacizumab to cisplatin and pemetrexed if eligible",
      appliesTo: maps, intervention: arms.maps.intervention,
      argumentsFor: [reason("maps-os", "Survival improved in the selected trial population.")],
      argumentsAgainst: [reason("maps-bp", "Severe high blood pressure increased."),
        reason("maps-clot", "Blood clots were more frequent. Bleeding risk also needs review.")],
    },
    {
      id: meso("surgery"), label: "Add pleurectomy decortication, usually extended, after initial chemotherapy",
      appliesTo: mars, intervention: arms.mars.intervention, conflictsWith: [meso("no-surgery")],
      coAdministered: marsBackbones,
      argumentsAgainst: [reason("mars-os", "Even in people fit for surgery, survival was worse with the operation."),
        reason("mars-interaction", "The excess risk of death with surgery was larger outside the pure epithelioid group."),
        reason("mars-early", "Among people who underwent surgery, 9% died within 90 days."),
        reason("mars-events", "Serious complications were more frequent."),
        reason("mars-qol", "Patients reported worse quality of life.")],
    },
    {
      id: meso("no-surgery"), label: "Discuss continuing chemotherapy without radical surgery",
      appliesTo: afterInduction, intervention: arms.mars.comparator, conflictsWith: [meso("surgery")],
      coAdministered: marsBackbones,
      argumentsFor: [reason("mars-os", "Among people fit for surgery, survival favoured chemotherapy alone. The trial did not study people too unwell for the operation."),
        reason("mars-interaction", "Surgery carried a larger excess risk of death in people whose tumours were not purely epithelioid."),
        reason("mars-qol", "In that same trial, people reported better quality of life without the operation.")],
    },
    {
      id: meso("atezo-non"), label: "Trial evidence for adding atezolizumab to bevacizumab, carboplatin and pemetrexed in non-epithelioid disease",
      appliesTo: beatNon, intervention: arms.beat.intervention,
      argumentsFor: [reason("beat-non", "The planned subgroup analysis favoured atezolizumab."),
        reason("beat-interaction", "The survival effect differed by cell type.")],
      argumentsAgainst: [reason("beat-os", "The trial missed its main survival endpoint."),
        reason("beat-ae", "More people reported severe treatment-related side effects.")],
    },
    {
      id: meso("atezo-epi"), label: "Trial evidence for adding atezolizumab to bevacizumab, carboplatin and pemetrexed in epithelioid disease",
      appliesTo: beatEpi, intervention: arms.beat.intervention,
      argumentsFor: [reason("beat-pfs", "The full trial showed a delay in progression or death.")],
      argumentsAgainst: [reason("beat-os", "Longer survival was not established overall."),
        reason("beat-interaction", "The survival effect differed by cell type."),
        reason("beat-non", "The favourable survival result was in non-epithelioid disease and cannot be assumed here."),
        reason("beat-epi", "There was no clear survival benefit in this subgroup.")],
    },
    {
      id: meso("durvalumab"), label: "Study of durvalumab with platinum and pemetrexed",
      appliesTo: first, intervention: arms.pre.intervention,
      coAdministered: platinumChoices,
      argumentsAgainst: [reason("pre-os", "The early study used a historical comparison. The separate randomised DREAM3R trial has posted results for two different control groups."),
        reason("pre-ae", "Severe side effects occurred.")],
    },
    {
      id: meso("salvage"), label: "Nivolumab after platinum chemotherapy without prior checkpoint therapy",
      appliesTo: relapse, intervention: arms.confirm.intervention,
      argumentsFor: [reason("confirm-pfs", "Nivolumab delayed progression or death compared with placebo.")],
      argumentsAgainst: [reason("confirm-os", "Longer follow-up left the survival benefit uncertain."),
        reason("confirm-ae", "Severe treatment-related side effects occurred more often."),
        reason("confirm-stop", "More people stopped because of side effects.")],
    },
  ],
}];
