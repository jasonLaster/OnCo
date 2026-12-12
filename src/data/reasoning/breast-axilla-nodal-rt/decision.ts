import type { DecisionModelInput } from "@/lib/reasoning/decision";
import {
  advanced, breast, itc, n1, negativeSample, post, residual, residualSample, responder, supremo,
} from "./situations";

const arg = (id: string, summary: string) => ({ claim: "axrt-" + id, summary });
const pending = ["axrt-residual-pending"];
const b51 = arg("b51", "B-51 found no clear reduction in invasive recurrence or breast cancer death. Its confidence interval still allows benefit or harm.");
const b51Limits = arg("b51-application", "The pooled result cannot establish that omission is equally safe for each operation or subtype. Outcomes for people with isolated tumour cells were not reported separately.");

export const decisions: DecisionModelInput[] = [{
  id: "breast-axilla-nodal-rt-decision",
  title: "Axillary surgery and regional radiation after chemotherapy, and chest-wall radiation after primary mastectomy",
  situation: breast,
  options: [
    {
      id: "stage-response", label: "Discuss targeted axillary dissection (TAD) after clinical response, with sentinel biopsy and retrieval of the marked node",
      intervention: [{ kind: "procedure", id: "targeted-axillary-dissection" }],
      appliesTo: { ...n1, breastProcedure: ["planning"], postNeoadjuvantClinicalNodes: ["ycN0"] },
      argumentsFor: [arg("clip", "The node marked before chemotherapy may be missed by sentinel mapping."),
        arg("tad", "Targeted dissection checks both the marked node and the sentinel nodes.")],
      argumentsAgainst: [arg("z1071", "Sentinel surgery can miss residual disease. A false-negative rate measures staging accuracy alone.")],
    },
    {
      id: "omit-alnd", label: "Discuss omitting completion dissection after negative targeted or dual-tracer sentinel staging",
      appliesTo: negativeSample,
      argumentsFor: [
        arg("omit-alnd", "Confirm removal of the marked node with the sentinel nodes, or at least three negative sentinel nodes with dual mapping."),
        arg("oma", "Recurrence was uncommon in a selected cohort. Most received nodal irradiation."),
      ],
      argumentsAgainst: [arg("sentina", "Clinical response and negative sampling can miss disease. Review mapping and retrieval before relying on the result.")],
      uncertainties: ["axrt-response-pending"],
    },
    {
      id: "review-itc", label: "Review isolated tumour cells separately with the multidisciplinary team",
      appliesTo: { ...itc, baselineNodalStatus: ["cN0", "cN1"], postNeoadjuvantClinicalNodes: ["ycN0"] },
      argumentsFor: [arg("icaro", "ICARO was retrospective and included both surgical strategies. The pooled rate cannot settle the choice.")],
    },
    {
      id: "alnd", label: "Discuss completion axillary lymph node dissection (ALND) for residual micro- or macrometastases",
      intervention: [{ kind: "procedure", id: "axillary-lymph-node-dissection" }],
      // Detailed pathology can be recorded without the coarser binary nodal field.
      appliesTo: [{ ...residualSample, residualNodes: ["ypn-positive"] }, residualSample], conflictsWith: ["axillary-rt"],
      argumentsFor: [arg("alnd", "Residual sentinel nodal metastases generally warrant completion dissection.")],
      uncertainties: pending,
    },
    {
      id: "axillary-rt", label: "Review the investigational alternative of axillary irradiation instead of completion dissection",
      intervention: [{ kind: "radiotherapy", id: "axillary-irradiation" }],
      appliesTo: { ...residualSample, ...n1, postNeoadjuvantClinicalNodes: ["ycN0"] }, conflictsWith: ["alnd"],
      argumentsAgainst: [arg("alnd", "Replacing dissection remains unresolved. Alliance A011202 and TAXIS include nodal irradiation in both arms. Trial eligibility needs separate review.")],
      uncertainties: pending,
    },
    {
      id: "advanced-alnd", label: "Discuss axillary dissection for initial cN2–3 disease before surgery",
      appliesTo: { ...advanced, breastProcedure: ["planning"] },
      argumentsFor: [arg("advanced", "Initial extensive nodal disease matters even after a clinical response.")],
    },
    {
      id: "persistent-alnd", label: "Discuss dissection for clinically persistent nodal disease before surgery",
      appliesTo: { ...post, breastProcedure: ["planning"], postNeoadjuvantClinicalNodes: ["ycN-positive"] },
      argumentsFor: [arg("persistent", "The clinically negative staging pathway does not apply.")],
    },
    {
      id: "omit-rni", label: "Discuss whole-breast irradiation alone after conservation",
      intervention: [{ kind: "radiotherapy", id: "whole-breast-irradiation" }],
      appliesTo: { ...responder, breastProcedure: ["conservation"] },
      argumentsFor: [b51],
      argumentsAgainst: [b51Limits],
    },
    {
      id: "omit-pmrt", label: "Discuss omitting both chest-wall and regional irradiation after mastectomy",
      appliesTo: [
        { ...responder, breastProcedure: ["mastectomy"], residualNodes: ["ypn0"] },
        { ...responder, breastProcedure: ["mastectomy"] },
      ],
      argumentsFor: [b51],
      argumentsAgainst: [b51Limits, arg("conditional", "The joint guideline still conditionally recommends irradiation. Review initial extent and individual risks.")],
    },
    {
      id: "high-risk-pmrt", label: "Discuss chest-wall and regional nodal irradiation after mastectomy",
      intervention: [{ kind: "radiotherapy", id: "chest-wall-and-regional-nodal-irradiation" }],
      appliesTo: [
        { ...advanced, breastProcedure: ["mastectomy"] },
        { ...residual, breastProcedure: ["mastectomy"], residualNodes: ["ypn-positive"] },
        { ...residual, breastProcedure: ["mastectomy"] },
      ],
      argumentsFor: [arg("high-pmrt", "Initial locally advanced disease or persistent nodal metastases support postmastectomy radiation.")],
    },
    {
      id: "advanced-rni", label: "Review regional irradiation after conservation despite a complete nodal response",
      intervention: [{ kind: "radiotherapy", id: "regional-nodal-irradiation" }],
      appliesTo: { ...advanced, breastProcedure: ["conservation"], postNeoadjuvantPathNodes: ["ypN0"] },
      argumentsFor: [arg("advanced-rni", "This is consensus guidance for initial cN2–3 disease, outside the B-51 population.")],
    },
    {
      id: "residual-rni", label: "Discuss regional irradiation with breast irradiation after conservation",
      intervention: [{ kind: "radiotherapy", id: "breast-and-regional-nodal-irradiation" }],
      appliesTo: { ...residual, breastProcedure: ["conservation"] },
      argumentsFor: [arg("residual-rni", "Guidance supports regional treatment when nodal metastases remain.")],
    },
    {
      id: "intermediate-pmrt", label: "Weigh chest-wall control against treatment burden after intermediate-risk primary mastectomy",
      intervention: [{ kind: "radiotherapy", id: "chest-wall-irradiation" }],
      appliesTo: supremo,
      argumentsFor: [arg("supremo-local", "SUPREMO found fewer chest-wall recurrences with irradiation.")],
      argumentsAgainst: [arg("supremo", "There was no clear overall survival gain.")],
    },
    {
      id: "primary-node-positive-pmrt", label: "Review chest-wall and regional radiation with one to three positive nodes after primary mastectomy and dissection",
      intervention: [{ kind: "radiotherapy", id: "chest-wall-and-regional-nodal-irradiation" }],
      appliesTo: { ...supremo, axillaryNodes: ["1-3"], axillaryStagingMethod: ["alnd"] },
      argumentsFor: [arg("pmrt", "Older trials of combined radiation fields found lower breast cancer mortality. Current absolute benefit may differ.")],
      argumentsAgainst: [arg("supremo", "The contemporary chest-wall trial asked a narrower question and found no clear survival gain.")],
    },
  ],
}];
