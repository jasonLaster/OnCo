import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

const arg = (key: string, summary: string) => ({ claim: id(key), summary });

function cabozantinib(key: "cabo-osteo" | "cabo-ewing", diagnosis: string, arm: typeof arms.caboOsteo): DecisionOptionInput {
  return {
    id: id(key), label: "Discuss cabozantinib for progressive " + diagnosis + " on single-arm evidence",
    appliesTo: arm.population, intervention: arm.intervention,
    argumentsFor: [arg(key + "-orr", "Some tumours shrank in the " + diagnosis + " cohort. CABONE had no comparison group.")],
    argumentsAgainst: [arg(key + "-lung", "Severe pneumothorax was reported during treatment.")],
  };
}

export const decisions: DecisionModelInput[] = [{
  id: "bone-sarcoma-decision", title: "Chemotherapy and treatment after progression in osteosarcoma and Ewing sarcoma",
  situation: { cancer: "sarcoma" },
  options: [
    {
      id: id("map-poor"), label: "Continue methotrexate, doxorubicin and cisplatin (MAP) after a poor response",
      appliesTo: s.poor, intervention: arms.poor.comparator,
      argumentsFor: [arg("map-choice", "Discuss continuing MAP after surgery."),
        arg("mapie-efs", "Adding ifosfamide and etoposide did not improve event-free survival."),
        { claim: "ossafe-euramos-mapie-os-hr", summary: "Early survival results left it unclear whether adding the two drugs helped people live longer." },
        arg("mapie-toxicity", "Severe side effects outside the blood were less common with MAP.")],
    },
    {
      id: id("mapie"), label: "MAP plus ifosfamide and etoposide (MAPIE) as the intensification tested in EURAMOS-1",
      appliesTo: s.poor, intervention: arms.poor.intervention,
      argumentsAgainst: [arg("mapie-efs", "The extra drugs did not improve event-free survival."),
        arg("mapie-toxicity", "More people had severe side effects with MAPIE.")],
    },
    {
      id: id("map-good"), label: "Continue MAP after a good response without adding maintenance interferon",
      appliesTo: s.good, intervention: arms.good.comparator,
      argumentsFor: [arg("ifn-efs", "Maintenance interferon did not clearly improve event-free survival."),
        arg("ifn-os-hr", "The early survival analysis could not establish whether adding interferon extended life.")],
    },
    {
      id: id("mtp"), label: "Discuss adding mifamurtide to MAP after complete resection of high-grade osteosarcoma (ages 2 to 30 at diagnosis)",
      appliesTo: s.mtp, intervention: ["methotrexate", "doxorubicin", "cisplatin", "mifamurtide"],
      argumentsFor: [arg("mtp-os", "Overall survival favoured mifamurtide in an analysis pooling two chemotherapy regimens. Check local access.")],
    },
    {
      id: id("regorafenib"), label: "Discuss regorafenib for progressive metastatic osteosarcoma",
      appliesTo: s.regorafenib, intervention: arms.rego.intervention,
      argumentsFor: [arg("rego-control", "REGOBONE documented short-term control after chemotherapy."),
        arg("sarc-pfs", "In a separate trial, regorafenib delayed progression compared with placebo."),
        { claim: "p177-sarc-os-claim", summary: "SARC024 did not show that people lived longer: the survival estimate was too uncertain to rule out benefit or harm, and people on placebo could switch to regorafenib." }],
      argumentsAgainst: [arg("rego-serious", "Serious treatment-related side effects occurred on regorafenib.")],
    },
    cabozantinib("cabo-osteo", "osteosarcoma", arms.caboOsteo),
    {
      id: id("vdc-ie"), label: "Preferred interval-compressed VDC/IE with local treatment for localised Ewing sarcoma",
      appliesTo: s.local, intervention: arms.interval.intervention,
      argumentsFor: [
        arg("interval-choice", "Discuss alternating vincristine, doxorubicin and cyclophosphamide with ifosfamide and etoposide."),
        arg("interval-efs", "Starting cycles every two weeks when counts recovered improved event-free survival compared with every three weeks."),
        arg("euro-efs", "The VDC/IE strategy also improved event-free survival compared with the VIDE strategy."),
        arg("euro-fever", "Severe fever with low neutrophils was less frequent than with VIDE."),
        arg("int-efs", "An earlier trial supported alternating ifosfamide and etoposide with a regimen that also included dactinomycin."),
        arg("int-os", "The earlier comparison also favoured the alternating regimen for overall survival."),
        arg("vtc-efs", "Adding cycles containing topotecan did not clearly improve event-free survival."),
        arg("vtc-os", "The topotecan trial found no significant difference in overall survival."),
      ],
    },
    {
      id: id("three-week"), label: "VDC/IE every three weeks as the conventional schedule",
      appliesTo: s.local, intervention: arms.interval.comparator,
      argumentsAgainst: [arg("interval-efs", "Event-free survival favoured the shorter planned interval.")],
    },
    {
      id: id("vide"), label: "Vincristine, ifosfamide, doxorubicin and etoposide (VIDE) induction as the European comparison",
      appliesTo: s.newlyDiagnosed, intervention: arms.euro.comparator,
      argumentsAgainst: [arg("euro-efs", "Event-free survival favoured VDC/IE."),
        arg("euro-fever", "Severe fever with low neutrophils was more frequent with the VIDE strategy.")],
    },
    {
      id: id("metastatic-vdc-ie"), label: "Discuss VDC/IE for newly diagnosed metastatic Ewing sarcoma",
      appliesTo: { cancer: "ewing-sarcoma", boneSarcomaSetting: ["metastatic-at-diagnosis"] }, intervention: arms.euro.intervention,
      argumentsFor: [arg("euro-efs", "The comparison with VIDE included metastatic disease. The rates pool stages."),
        arg("euro-fever", "Severe fever with low neutrophils was less frequent across the trial.")],
    },
    {
      id: id("bumel"), label: "Discuss busulfan and melphalan with autologous stem cell rescue after VIDE for selected localised high-risk disease",
      appliesTo: s.highRisk, intervention: arms.highRisk.intervention,
      argumentsFor: [arg("high-risk-efs", "Event-free survival favoured high-dose treatment in this selected population."),
        arg("high-risk-os", "Overall survival also favoured high-dose treatment.")],
      argumentsAgainst: [arg("high-risk-deaths", "Treatment-related deaths occurred in both groups.")],
    },
    {
      id: id("vai-lung"), label: "Vincristine, dactinomycin and ifosfamide (VAI) with whole-lung irradiation after VIDE and initial VAI",
      appliesTo: s.pulmonary, intervention: arms.pulmonary.comparator,
      argumentsFor: [arg("pulmonary-efs", "Replacing this strategy with high-dose treatment showed no clear event-free survival advantage."),
        arg("pulmonary-os", "Overall survival did not clearly differ between strategies."),
        arg("pulmonary-deaths", "Deaths from treatment toxicity occurred only in the high-dose group.")],
    },
    cabozantinib("cabo-ewing", "Ewing sarcoma", arms.caboEwing),
  ],
}];
