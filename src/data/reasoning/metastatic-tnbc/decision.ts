import type { DecisionModelInput } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";
import { brca, first, highCps, later, low, metastatic, noIo } from "./situations";

const withoutCheckpoint: Situation[] = [{ ...first, pdl1Cps: ["below-10"] }, noIo];
const sg = "sacituzumab-govitecan";
const tdxd = "trastuzumab-deruxtecan";
const parpQuestion = "mtnbc-no-parp-io-rct";
const order = "mtnbc-no-order-rct";
const alternating = "mtnbc-no-alternation-rct";

// Options represent alternatives at the current line. Prior exposure is required only for a named
// switch, never inferred from the line number or imposed on every use of the second drug.
export const decisions: DecisionModelInput[] = [{
  id: "metastatic-tnbc-sequencing-decision",
  title: "Systemic treatment by line in metastatic triple-negative breast cancer",
  situation: metastatic,
  options: [
    {
      id: "mtnbc-pembro-chemo", label: "First-line pembrolizumab with chemotherapy", appliesTo: highCps,
      intervention: ["pembrolizumab"], conflictsWith: ["mtnbc-pembro-sg"],
      // KEYNOTE-355 (NCT02819518, ClinicalTrials.gov arms, read 2026-12-12): "one of three background chemotherapy
      // regimens at investigator's discretion: 1) nab-paclitaxel ..., 2) paclitaxel ..., OR 3) gemcitabine/carboplatin".
      coAdministered: [["nab-paclitaxel"], ["paclitaxel"], ["gemcitabine", "carboplatin"]],
      argumentsFor: [
        { claim: "mtnbc-keynote-pfs", summary: "Adding pembrolizumab delayed progression." },
        { claim: "mtnbc-keynote-355-asia-os", summary: "The Asian subgroup also favoured pembrolizumab. These patients contributed to the main analysis." },
        { claim: "mtnbc-keynote-os", summary: "Final follow-up showed longer survival at CPS ≥10." },
      ],
      argumentsAgainst: [{ claim: "mtnbc-ascent-04-pfs", summary: "Changing the chemotherapy partner to sacituzumab prolonged progression-free survival." }],
      uncertainties: [parpQuestion],
    },
    {
      id: "mtnbc-pembro-sg", label: "First-line sacituzumab govitecan with pembrolizumab", appliesTo: highCps,
      intervention: [sg, "pembrolizumab"], conflictsWith: ["mtnbc-pembro-chemo"],
      argumentsFor: [{ claim: "mtnbc-ascent-04-pfs", summary: "Longer progression-free survival than with chemotherapy plus pembrolizumab. Survival follow-up was immature." }],
      uncertainties: [order],
    },
    {
      id: "mtnbc-first-sg", label: "First-line sacituzumab govitecan alone", appliesTo: withoutCheckpoint,
      intervention: [sg], conflictsWith: ["mtnbc-first-dato"],
      argumentsFor: [{ claim: "mtnbc-ascent-03-pfs", summary: "Delayed progression versus chemotherapy when checkpoint inhibition was unsuitable." }],
      uncertainties: [order],
    },
    {
      id: "mtnbc-first-dato", label: "First-line datopotamab deruxtecan", appliesTo: withoutCheckpoint,
      intervention: ["datopotamab-deruxtecan"], conflictsWith: ["mtnbc-first-sg"],
      argumentsFor: [
        { claim: "mtnbc-tropion-pfs", summary: "Delayed progression versus chemotherapy." },
        { claim: "mtnbc-tropion-os", summary: "Improved survival versus chemotherapy. There was no sacituzumab arm." },
      ],
    },
    {
      id: "mtnbc-olaparib", label: "Olaparib for an inherited BRCA variant", appliesTo: brca,
      intervention: ["olaparib"], conflictsWith: ["mtnbc-talazoparib"], uncertainties: [parpQuestion],
      argumentsFor: [{ claim: "mtnbc-olympiad-pfs", summary: "Delayed progression in the broader HER2-negative trial." }],
      argumentsAgainst: [{ claim: "mtnbc-olympiad-os", summary: "Survival benefit remained uncertain at extended follow-up." }],
    },
    {
      id: "mtnbc-talazoparib", label: "Talazoparib for an inherited BRCA variant", appliesTo: brca,
      intervention: ["talazoparib"], conflictsWith: ["mtnbc-olaparib"], uncertainties: [parpQuestion],
      argumentsFor: [{ claim: "mtnbc-embraca-pfs", summary: "Delayed progression in the broader HER2-negative trial." }],
      argumentsAgainst: [
        { claim: "mtnbc-embraca-os-interim", summary: "The interim analysis left a survival benefit uncertain." },
        { claim: "mtnbc-embraca-os", summary: "The final analysis of the same trial remained inconclusive." },
      ],
    },
    {
      id: "mtnbc-later-sg", label: "Sacituzumab govitecan after prior treatment (ASCENT)", appliesTo: later, intervention: [sg],
      argumentsFor: [
        { claim: "mtnbc-ascent-pfs", summary: "Delayed progression in previously treated disease without brain metastases." },
        { claim: "mtnbc-ascent-os", summary: "Longer survival in that population. This comparison does not establish benefit from retreatment." },
        { claim: "sacituzumab-metastatic-os", summary: "This is the same ASCENT survival comparison without brain metastases, limited to metastatic disease." },
        { claim: "mtnbc-ascent-final-os", summary: "The final analysis also found longer survival across the trial, including people with brain metastases." },
      ],
      argumentsAgainst: [{ claim: "mtnbc-ascent-final-trop2", summary: "The exploratory analysis did not establish Trop-2 expression as a way to select patients." }],
      uncertainties: [alternating],
    },
    {
      id: "mtnbc-later-tdxd", label: "Trastuzumab deruxtecan after chemotherapy in HER2-low disease", appliesTo: low, intervention: [tdxd],
      argumentsFor: [{ claim: "mtnbc-db04-pfs", summary: "Exploratory progression-free survival signal in a small subgroup." }],
      argumentsAgainst: [{ claim: "mtnbc-db04-os", summary: "The updated subgroup survival interval includes no benefit." }],
      uncertainties: [order],
    },
    {
      id: "mtnbc-sg-to-tdxd", label: "Trastuzumab deruxtecan after sacituzumab govitecan", appliesTo: low,
      intervention: [tdxd], requiresPrior: [sg], conflictsWith: ["mtnbc-tdxd-to-sg"], uncertainties: [order],
      argumentsAgainst: [
        { claim: "mtnbc-adc-sg-first", summary: "Short median time without progression in a selected triple-negative cohort." },
        { claim: "mtnbc-adc-orders", summary: "Receptor status differed by order, limiting comparisons." },
      ],
    },
    {
      id: "mtnbc-tdxd-to-sg", label: "Sacituzumab govitecan after trastuzumab deruxtecan", appliesTo: low,
      intervention: [sg], requiresPrior: [tdxd], conflictsWith: ["mtnbc-sg-to-tdxd"], uncertainties: [order],
      argumentsAgainst: [{ claim: "mtnbc-adc-orders", summary: "The reverse order was observed mostly in hormone receptor-positive disease. Its median cannot predict triple-negative outcomes." }],
    },
  ],
}];
