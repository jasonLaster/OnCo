import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { cep, cilta, elra, ide, isa, maia, per, tec, tecDara } from "./bindings";
import { cartitude, cepheus, cohortC, dreamm8, imroz, ineligible, karmma, magnetismm, magnetismm32, majestec, majestec3, majestec9, myeloma, perseus } from "./situations";

const firstLine: DecisionOptionInput[] = [
  {
    id: "mm-d-vrd-transplant", label: "Daratumumab with VRd around transplant, then with lenalidomide",
    appliesTo: perseus, intervention: per.intervention,
    argumentsFor: [
      { claim: "mm-perseus-pfs", summary: "Longer time alive without progression with the whole strategy." },
      { claim: "mm-perseus-response", summary: "More people reached a complete response or better." },
      { claim: "mm-perseus-mrd-negative", summary: "More people had no detectable residual disease." },
    ],
    argumentsAgainst: [{ claim: "mm-perseus-harms", summary: "Serious adverse events were more common." }],
  },
  {
    id: "mm-isa-vrd", label: "Isatuximab with VRd, then with Rd",
    appliesTo: imroz, intervention: isa.intervention,
    argumentsFor: [
      { claim: "mm-imroz-pfs", summary: "Longer progression-free survival through age 80 in IMROZ." },
      { claim: "mm-imroz-response", summary: "More complete responses with no detectable residual disease." },
    ],
    argumentsAgainst: [{ claim: "mm-imroz-harms", summary: "Serious adverse events were common in both groups." }],
    uncertainties: ["mm-no-quadruplet-comparison"],
  },
  {
    id: "mm-d-vrd-no-transplant", label: "Daratumumab with VRd, then with Rd without initial transplant",
    appliesTo: { ...cepheus, myelomaTransplant: ["ineligible"] }, intervention: cep.intervention,
    argumentsFor: [
      { claim: "mm-cepheus-pfs", summary: "Progression was delayed in a mixed population including people who deferred transplant." },
      { claim: "mm-cepheus-response", summary: "More complete responses with no detectable residual disease." },
    ],
    argumentsAgainst: [
      { claim: "mm-cepheus-os", summary: "Overall survival remained uncertain during ongoing follow-up." },
      { claim: "mm-cepheus-harms", summary: "Severe neutropenia was more frequent." },
    ],
    uncertainties: ["mm-no-quadruplet-comparison"],
  },
  {
    id: "mm-d-rd", label: "Daratumumab with lenalidomide and dexamethasone",
    appliesTo: ineligible, intervention: maia.intervention,
    argumentsFor: [
      { claim: "mm-maia-pfs", summary: "Adding daratumumab to Rd delayed progression." },
      { claim: "mm-maia-os", summary: "More people were alive at seven years." },
    ],
    argumentsAgainst: [{ claim: "mm-maia-harms", summary: "Severe infections were more common." }],
  },
];

const atRelapse: DecisionOptionInput[] = [
  {
    id: "mm-cilta-cel", label: "Cilta-cel after one to three prior lines",
    appliesTo: cartitude, intervention: cilta, requiresPrior: ["lenalidomide"],
    argumentsFor: [
      { claim: "mm-cartitude-pfs", summary: "Longer time without progression versus PVd or DPd." },
      { claim: "mm-cartitude-os", summary: "Interim overall survival favoured the cilta-cel strategy." },
    ],
    argumentsAgainst: [
      { claim: "mm-cartitude-harms", summary: "Cytokine release syndrome and ICANS occurred after infusion." },
      { claim: "mm-cartitude-neurology", summary: "Other neurological events included cranial nerve palsy, which can appear later." },
    ],
    uncertainties: ["mm-no-bcma-head-to-head"],
  },
  {
    id: "mm-ide-cel", label: "Ide-cel after two to four regimens including daratumumab",
    appliesTo: karmma, intervention: ide, requiresPrior: ["daratumumab"],
    argumentsFor: [{ claim: "mm-karmma-pfs", summary: "Longer progression-free survival than with standard regimens." }],
    argumentsAgainst: [
      { claim: "mm-karmma-os", summary: "The interim survival comparison is inconclusive with extensive crossover." },
      { claim: "mm-karmma-harms", summary: "Most infused participants developed cytokine release syndrome." },
    ],
    uncertainties: ["mm-no-bcma-head-to-head"],
  },
  {
    // DREAMM-8 (NCT04484623): at least one prior line including lenalidomide, ECOG 0 to 2, no prior BCMA
    // therapy. The exposure values all include an immunomodulatory drug; no dimension records lenalidomide exposure alone.
    id: "mm-belantamab-pd", label: "Belantamab mafodotin with pomalidomide and dexamethasone after treatment that included lenalidomide",
    appliesTo: dreamm8, intervention: ["belantamab-mafodotin", "pomalidomide", "dexamethasone"],
    argumentsFor: [
      { claim: "mm-dreamm-8-pfs", summary: "Longer time without progression than pomalidomide with bortezomib and dexamethasone." },
      { claim: "mm-dreamm-8-response", summary: "More complete responses." },
    ],
    argumentsAgainst: [{ claim: "mm-dreamm-8-safety", summary: "Eye side effects were common and led some people to stop the drug." }],
    uncertainties: ["mm-no-bcma-head-to-head"],
  },
  {
    id: "mm-teclistamab-daratumumab", label: "Teclistamab with daratumumab after one to three prior lines without anti-CD38 refractoriness",
    appliesTo: majestec3, intervention: tecDara, requiresPrior: ["lenalidomide"],
    argumentsFor: [
      { claim: "mm-majestec-3-pfs", summary: "Substantially longer progression-free survival than DPd or DVd." },
      { claim: "mm-majestec-3-os", summary: "Higher estimated 36-month overall survival than DPd or DVd." },
    ],
    argumentsAgainst: [{ claim: "mm-majestec-3-harms", summary: "Serious adverse events and early infectious deaths occurred." }],
    uncertainties: ["mm-no-bcma-head-to-head"],
  },
  {
    id: "mm-teclistamab-early", label: "Teclistamab alone after one to three prior lines including an anti-CD38 antibody and lenalidomide",
    appliesTo: majestec9, intervention: tec, requiresPrior: ["lenalidomide"],
    argumentsFor: [
      { claim: "mm-majestec-9-pfs", summary: "Longer interim progression-free survival than PVd or Kd." },
      { claim: "mm-majestec-9-os", summary: "Interim overall survival favoured teclistamab over PVd or Kd." },
    ],
    argumentsAgainst: [
      { claim: "mm-majestec-9-harms", summary: "Grade 3 or 4 infections were more common than with PVd or Kd." },
      { claim: "mm-majestec-9-crs-harm", summary: "Cytokine release syndrome was common, mostly grade 1 or 2." },
    ],
    uncertainties: ["mm-no-bcma-head-to-head"],
  },
  {
    id: "mm-elranatamab-early", label: "Elranatamab alone after one to four prior lines including an anti-CD38 antibody and lenalidomide",
    appliesTo: magnetismm32, intervention: elra, requiresPrior: ["lenalidomide"],
    argumentsFor: [
      { claim: "mm-magnetismm-32-pfs", summary: "Higher interim 12-month progression-free survival than EPd, PVd or Kd." },
    ],
    argumentsAgainst: [
      { claim: "mm-magnetismm-32-harms", summary: "Grade 3 or 4 infections were more common than with combination therapy." },
      { claim: "mm-magnetismm-32-crs-harm", summary: "Cytokine release syndrome was common." },
    ],
    uncertainties: ["mm-no-bcma-head-to-head"],
  },
  {
    id: "mm-teclistamab", label: "Teclistamab alone without previous BCMA therapy",
    appliesTo: majestec, intervention: tec,
    argumentsFor: [
      { claim: "mm-majestec-response", summary: "Responses in a single-arm study after at least three lines." },
      { claim: "mm-majestec-duration", summary: "Follow-up measured time without progression from the first dose." },
    ],
    argumentsAgainst: [{ claim: "mm-majestec-harms", summary: "Severe infections and cytokine release syndrome were common." }],
    uncertainties: ["mm-no-bcma-head-to-head"],
  },
  {
    id: "mm-elranatamab", label: "Elranatamab alone in triple-class-refractory disease",
    appliesTo: { ...magnetismm, myelomaExposure: ["triple-class-refractory"], priorMyelomaLines: ["three", "four", "five-or-more"] },
    intervention: elra,
    argumentsFor: [
      { claim: "mm-magnetismm-response", summary: "Responses were seen in one group, including some patients treated after two lines." },
      { claim: "mm-magnetismm-duration", summary: "Follow-up measured progression-free survival from the first dose." },
    ],
    argumentsAgainst: [{ claim: "mm-magnetismm-harms", summary: "Severe infections and cytokine release syndrome were common." }],
    uncertainties: ["mm-no-bcma-head-to-head"],
  },
  {
    id: "mm-teclistamab-after-bcma", label: "Teclistamab after BCMA CAR-T or an antibody-drug conjugate",
    appliesTo: cohortC, intervention: tec,
    argumentsFor: [{ claim: "mm-majestec-c-response", summary: "Some people responded in the small, uncontrolled cohort C." }],
    argumentsAgainst: [
      { claim: "mm-majestec-c-duration", summary: "Median time without progression was short in this mixed cohort." },
      { claim: "mm-majestec-c-harms", summary: "Infections included fatal cases." },
    ],
    uncertainties: ["mm-no-bcma-sequence"],
  },
];

// Alternatives at one treatment decision. A first-line choice does not preclude a later relapse option.
export const decisions: DecisionModelInput[] = [{
  id: "myeloma-treatment-decision",
  title: "First treatment for multiple myeloma and BCMA-directed options at relapse",
  situation: myeloma,
  options: [firstLine, atRelapse].flatMap(group => group.map(option => {
    const against = [...(option.argumentsAgainst ?? [])];
    if (option.uncertainties?.includes("mm-no-quadruplet-comparison")) {
      against.push({ claim: "mm-quadruplet-choice", summary: "Differences between IMROZ and CEPHEUS prevent ranking the quadruplets." });
    }
    if (option.uncertainties?.includes("mm-no-bcma-head-to-head")) {
      against.push({ claim: "mm-bcma-choice", summary: "Separate standard-care trials and later-line single-arm studies differ in controls, eligibility, crossover and time at risk, so cross-trial comparisons cannot establish superiority over other BCMA options." });
    }
    return { ...option, argumentsAgainst: against, conflictsWith: group.filter(other => other.id !== option.id).map(other => other.id) };
  })),
}];
