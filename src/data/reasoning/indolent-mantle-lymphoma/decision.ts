import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { iml } from "./cohorts";
import { flAugment, flAxi, flFirst, flLater, flMosun, follicular, mantle, mclBtkNaive, mclEcho, mclPostBtk, mclShine, mclSympatico, mclTriangle } from "./situations";

const reason = (claim: string, summary: string) => ({ claim: iml(claim), summary });
const flComparison = [iml("fl-no-car-t-bispecific-comparison")];
const mclSequence = [iml("mcl-no-post-btk-sequence")];
const triangleWith = "mcl-triangle-ibrutinib-transplant";
const triangleWithout = "mcl-triangle-ibrutinib-no-transplant";
const triangleControl = "mcl-triangle-transplant-control";
// GALLIUM (corpus trial record, src/data/trials-soc-wave.ts): "obinutuzumab or rituximab with the investigator's
// chemotherapy (bendamustine, CHOP or CVP)". CHOP and CVP written out as their drugs.
const galliumChemotherapy = [["bendamustine"], ["cyclophosphamide", "doxorubicin", "vincristine", "prednisone"], ["cyclophosphamide", "vincristine", "prednisone"]];
// TRIANGLE (NCT02858258, ClinicalTrials.gov interventions, read 2026-12-12): "Alternating 3x R-CHOP (Rituximab,
// Cyclophosphamide, Doxorubicine, Vincristine, Prednisone) / 3x R-DHAP (Rituximab, Dexamethasone, Ara-C, Cisplatine,
// G-CSF)". Both are given, so one backbone; transplant conditioning (THAM or BEAM) belongs to the procedure, not here.
const triangleInduction = [["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone", "dexamethasone", "cytarabine", "cisplatin"]];

export const decisions: DecisionModelInput[] = [
  {
    id: "follicular-lymphoma-decision", title: "Trial evidence for follicular lymphoma treatment", situation: follicular,
    options: [
      {
        id: "fl-obinutuzumab-chemo", label: "Obinutuzumab with chemotherapy and antibody maintenance",
        appliesTo: flFirst, intervention: arms.gallium.intervention, coAdministered: galliumChemotherapy,
        argumentsFor: [reason("gallium-pfs", "Longer time without progression than with rituximab-based therapy.")],
        argumentsAgainst: [reason("gallium-os", "The trial did not show longer survival."),
          reason("gallium-serious", "More serious adverse events with obinutuzumab. The choice of chemotherapy also matters for infection risk.")],
      },
      {
        id: "fl-rituximab-chemo", label: "Rituximab with chemotherapy and antibody maintenance",
        appliesTo: flFirst, intervention: arms.gallium.comparator, coAdministered: galliumChemotherapy,
        argumentsFor: [reason("gallium-serious", "Serious adverse events were less frequent in the rituximab arm.")],
        argumentsAgainst: [reason("gallium-pfs", "Progression-free survival was shorter than with obinutuzumab-based therapy.")],
      },
      {
        id: "fl-lenalidomide-first", label: "Lenalidomide with rituximab as first treatment",
        appliesTo: flFirst, intervention: arms.relevance.intervention,
        argumentsFor: [reason("relevance-neutropenia", "Severe neutropenia was less frequent with lenalidomide."),
          reason("relevance-os", "Long-term survival estimates were similar in both arms.")],
        argumentsAgainst: [reason("relevance-pfs", "The combination did not establish superior efficacy or formal equivalence."),
          reason("relevance-skin", "Severe skin reactions were more frequent.")],
      },
      {
        id: "fl-lenalidomide-relapse", label: "Lenalidomide with rituximab after relapse",
        appliesTo: flAugment, intervention: arms.augment.intervention,
        argumentsFor: [reason("augment-pfs", "Adding lenalidomide prolonged progression-free survival in patients whose lymphoma was not refractory to rituximab."),
          reason("augment-os", "The long-term survival estimate favoured the combination in the pooled indolent lymphoma cohort.")],
        argumentsAgainst: [reason("augment-neutropenia", "Severe neutropenia was more frequent with the combination.")],
      },
      {
        id: "fl-rituximab-relapse", label: "Rituximab alone after relapse",
        appliesTo: flAugment, intervention: arms.augment.comparator,
        argumentsFor: [reason("augment-neutropenia", "Severe neutropenia was less frequent with rituximab alone.")],
        argumentsAgainst: [reason("augment-pfs", "Progression-free survival was shorter than when lenalidomide was added.")],
      },
      {
        id: "fl-axi-cel", label: "Axicabtagene ciloleucel after multiple prior lines",
        appliesTo: flAxi, intervention: arms.axi.intervention, uncertainties: flComparison,
        argumentsFor: [reason("zuma5-orr", "The single-arm study recorded responses in a pooled indolent lymphoma population."),
          reason("zuma5-fl-lymphoma-pfs", "Extended follow-up measured freedom from lymphoma progression or lymphoma-related death.")],
        argumentsAgainst: [reason("zuma5-crs", "Severe cytokine release syndrome occurred."),
          reason("zuma5-neuro", "Severe neurologic events occurred.")],
      },
      {
        id: "fl-tisa-cel", label: "Tisagenlecleucel after multiple prior lines",
        appliesTo: flLater, intervention: arms.tisa.intervention, uncertainties: flComparison,
        argumentsFor: [reason("elara-cr", "The single-arm study recorded complete responses.")],
        argumentsAgainst: [reason("elara-crs", "Cytokine release syndrome occurred."),
          reason("elara-icans", "Immune effector cell-associated neurotoxicity occurred.")],
      },
      {
        id: "fl-mosunetuzumab", label: "Mosunetuzumab after multiple prior lines",
        appliesTo: flMosun, intervention: arms.mosun.intervention, uncertainties: flComparison,
        argumentsFor: [reason("mosun-cr", "The single-arm study recorded complete responses with a fixed-duration regimen.")],
        argumentsAgainst: [reason("mosun-crs", "Cytokine release syndrome was common and concentrated early in treatment.")],
      },
    ],
  },
  {
    id: "mantle-cell-lymphoma-decision", title: "Trial evidence for mantle cell lymphoma treatment", situation: mantle,
    options: [
      {
        id: triangleWithout, label: "Ibrutinib with intensive immunochemotherapy and maintenance without autologous transplant",
        appliesTo: mclTriangle, intervention: arms.triangleTransplant.comparator, conflictsWith: [triangleWith, triangleControl],
        coAdministered: triangleInduction,
        argumentsFor: [reason("triangle-ai-i", "Adding transplant did not establish superior failure-free survival."),
          reason("triangle-i-a-os", "Survival was longer than with the transplant regimen without ibrutinib."),
          reason("triangle-ai-i-infections", "Severe infections during maintenance or follow-up were less frequent without transplant.")],
        argumentsAgainst: [reason("ibrutinib-us-withdrawal", "The company withdrew its US approval for previously treated mantle cell lymphoma.")],
      },
      {
        id: triangleWith, label: "Ibrutinib with intensive immunochemotherapy, autologous transplant and maintenance",
        appliesTo: mclTriangle, intervention: arms.triangleTransplant.intervention, conflictsWith: [triangleWithout, triangleControl],
        coAdministered: triangleInduction,
        argumentsFor: [reason("triangle-ai-a", "Adding ibrutinib to the transplant regimen improved failure-free survival."),
          reason("triangle-ai-a-os", "People also lived longer when ibrutinib was added to the same transplant regimen.")],
        argumentsAgainst: [reason("triangle-ai-i", "Adding transplant to the ibrutinib regimen did not establish superior failure-free survival."),
          reason("triangle-ai-i-haem", "Severe blood-related harms were more frequent when transplant was added."),
          reason("ibrutinib-us-withdrawal", "The company withdrew its US approval for previously treated mantle cell lymphoma.")],
      },
      {
        id: triangleControl, label: "Intensive immunochemotherapy and autologous transplant without ibrutinib",
        appliesTo: mclTriangle, intervention: arms.triangleSurvival.comparator, conflictsWith: [triangleWith, triangleWithout],
        coAdministered: triangleInduction,
        argumentsAgainst: [reason("triangle-i-a-os", "Survival was shorter than with the ibrutinib regimen without transplant.")],
      },
      {
        id: "mcl-acalabrutinib-br", label: "Acalabrutinib with bendamustine and rituximab",
        appliesTo: mclEcho, intervention: arms.echo.intervention,
        argumentsFor: [reason("echo-pfs", "Longer time without progression versus bendamustine and rituximab with placebo.")],
        argumentsAgainst: [reason("echo-os", "The trial did not establish longer survival."),
          reason("echo-infections", "The crude rate of severe infections was higher with acalabrutinib.")],
      },
      {
        id: "mcl-br", label: "Bendamustine and rituximab",
        appliesTo: mclEcho, intervention: arms.echo.comparator,
        argumentsFor: [reason("echo-infections", "The crude rate of severe infections was lower in the control arm.")],
        argumentsAgainst: [reason("echo-pfs", "Progression-free survival was shorter than when acalabrutinib was added.")],
      },
      {
        id: "mcl-shine-ibrutinib-br", label: "Historical trial evidence for ibrutinib with bendamustine and rituximab",
        appliesTo: mclShine, intervention: arms.shine.intervention,
        argumentsFor: [reason("shine-pfs", "Longer time without progression than with bendamustine and rituximab with placebo.")],
        argumentsAgainst: [reason("shine-survival-limit", "The trial did not show longer survival."),
          reason("shine-high-grade", "High-grade adverse events were more frequent."),
          reason("ibrutinib-us-withdrawal", "The company withdrew its US approval for previously treated mantle cell lymphoma.")],
      },
      {
        id: "mcl-ibrutinib-venetoclax", label: "Ibrutinib with venetoclax for relapsed disease",
        appliesTo: mclSympatico, intervention: arms.sympatico.intervention,
        argumentsFor: [reason("sympatico-pfs", "Time without progression was longer than with ibrutinib alone in the trial.")],
        argumentsAgainst: [reason("sympatico-os", "The trial did not establish longer survival."),
          reason("sympatico-neutropenia", "Severe neutropenia was more frequent."),
          reason("ibrutinib-us-withdrawal", "The company withdrew its US approval for previously treated mantle cell lymphoma.")],
      },
      {
        id: "mcl-acalabrutinib", label: "Acalabrutinib alone for relapsed disease",
        appliesTo: mclBtkNaive, intervention: ["acalabrutinib"],
        argumentsFor: [reason("mcl-acalabrutinib-response", "Most patients responded in a single-arm trial.")],
        argumentsAgainst: [reason("mcl-acalabrutinib-safety", "Severe low blood counts and pneumonia occurred.")],
      },
      {
        id: "mcl-zanubrutinib", label: "Zanubrutinib alone for relapsed disease",
        appliesTo: mclBtkNaive, intervention: ["zanubrutinib"],
        argumentsFor: [reason("mcl-zanubrutinib-response", "Most patients responded in a single-arm trial.")],
        argumentsAgainst: [reason("mcl-zanubrutinib-safety", "Severe low blood counts and lung infections occurred.")],
      },
      {
        id: "mcl-ibrutinib", label: "Ibrutinib alone for relapsed disease",
        appliesTo: mclBtkNaive, intervention: ["ibrutinib"],
        argumentsFor: [reason("mcl-ibrutinib-pfs", "Time without progression was longer than with temsirolimus in a randomised trial."),
          reason("mcl-ibrutinib-safety", "Severe treatment side effects were less frequent than with temsirolimus.")],
        argumentsAgainst: [reason("sympatico-pfs", "Time without progression was shorter than when venetoclax was added."),
          reason("ibrutinib-us-withdrawal", "The company withdrew its US approval for previously treated mantle cell lymphoma.")],
      },
      {
        id: "mcl-brexu-cel", label: "Brexucabtagene autoleucel after a covalent BTK inhibitor",
        appliesTo: mclPostBtk, intervention: arms.brexu.intervention, uncertainties: mclSequence,
        argumentsFor: [reason("zuma2-orr", "Responses were common among infused patients in the single-arm pivotal cohort.")],
        argumentsAgainst: [reason("zuma2-crs", "Severe cytokine release syndrome occurred."),
          reason("zuma2-neuro", "Severe neurologic events occurred.")],
      },
      {
        id: "mcl-pirtobrutinib", label: "Pirtobrutinib after a covalent BTK inhibitor",
        appliesTo: mclPostBtk, intervention: arms.bruin.intervention, uncertainties: mclSequence,
        argumentsFor: [reason("bruin-orr", "Responses occurred following covalent inhibitor treatment in a single-arm cohort.")],
        argumentsAgainst: [reason("bruin-infections", "Severe infections occurred in the mantle cell lymphoma safety population.")],
      },
    ],
  },
];
