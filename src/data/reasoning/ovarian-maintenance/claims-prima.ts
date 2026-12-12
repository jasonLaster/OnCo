import type { ClaimInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { response, wildType, withHrd, withMutation, withoutHrd } from "./situations";
import { firstLineRegimen } from "./bindings";

const intervention = ["niraparib"];
const pfs = { endpoint: "progression-free-survival", timeOrigin: "randomization" } as const;
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
const update = "The update was an ad hoc investigator assessment. Blinded independent central review measured the primary endpoint.";
const uncertain = "The interval includes no difference. This does not establish equal survival.";
const exploratory = "Formal survival testing stopped at the overall population. Subgroup estimates are descriptive.";

function updated(key: string, situation: Situation, statement: string): ClaimInput {
  return {
    id: `ovarian-prima-pfs-${key}`, statement, intervention, situation, kind: "effect", outcome: pfs,
    evidence: [{ result: `prima-pfs-${key}-investigator`, direction: "supports", inference: "randomized-subgroup",
      applicability: { analysis: update, subgroup: "The BRCA and repair-status breakdown is descriptive and cannot establish an interaction." } }],
  };
}

export const primaClaims: ClaimInput[] = [
  {
    id: "ovarian-prima-pfs", kind: "effect", intervention, situation: response, outcome: pfs,
    statement: "In PRIMA patients at high risk of recurrence, niraparib delayed progression or death versus placebo (hazard ratio 0.62 by central review and 0.66 in the later investigator assessment).",
    evidence: [
      { result: "prima-pfs-itt-central", direction: "supports", inference: "randomized-comparison" },
      { result: "prima-pfs-itt-investigator", direction: "supports", inference: "randomized-comparison", applicability: { analysis: update }, overlapNote: "Same patients with longer follow-up and a different assessor." },
    ],
  },
  {
    id: "ovarian-prima-os", kind: "effect", regimen: firstLineRegimen, intervention, situation: response, outcome: os,
    statement: "PRIMA found no overall survival advantage for niraparib over placebo at final analysis (median 46.6 versus 48.8 months, hazard ratio 1.01, 95% CI 0.84 to 1.23).",
    evidence: [{ result: "prima-os-final", direction: "supports", inference: "randomized-comparison", applicability: { imprecise: uncertain } }],
  },
  {
    id: "ovarian-prima-pfs-without-os", kind: "effect", intervention, situation: response,
    statement: "At high risk of recurrence in PRIMA, niraparib prolonged time without progression while the final analysis showed no clear improvement in overall survival.",
    premises: ["ovarian-prima-pfs", "ovarian-prima-os"],
  },
  {
    id: "ovarian-prima-pfs-hrd", kind: "effect", intervention, situation: withHrd(response), outcome: pfs,
    statement: "In HRD-positive PRIMA patients, the hazard ratio for progression or death with niraparib versus placebo was 0.43 by central review and 0.51 in the investigator update.",
    evidence: [
      { result: "prima-pfs-hrd-central", direction: "supports", inference: "randomized-subgroup" },
      { result: "prima-pfs-hrd-investigator", direction: "supports", inference: "randomized-subgroup", applicability: { analysis: update }, overlapNote: "The same HRD-positive population assessed by investigators at later follow-up." },
    ],
  },
  updated("brca", withMutation(withHrd(response)),
    "In HRD-positive PRIMA patients with a tumour BRCA mutation, the updated hazard ratio for progression or death with niraparib versus placebo was 0.43 (95% CI 0.31 to 0.59)."),
  updated("wt", wildType(response),
    "In HRD-positive PRIMA patients without a tumour BRCA mutation, the updated hazard ratio for progression or death was 0.67 (95% CI 0.45 to 1.00), with the upper limit reaching no effect."),
  updated("negative", withoutHrd(response),
    "In repair-proficient PRIMA patients, the updated hazard ratio for progression or death with niraparib versus placebo was 0.67 (95% CI 0.50 to 0.89)."),
  {
    id: "ovarian-prima-os-hrd", kind: "effect", regimen: firstLineRegimen, intervention, situation: withHrd(response), outcome: os,
    statement: "In HRD-positive PRIMA patients, the hazard ratio for death with niraparib versus placebo was 0.95 (95% CI 0.70 to 1.29), with no formal test after the overall result.",
    evidence: [{ result: "prima-os-hrd", direction: "supports", inference: "randomized-subgroup", applicability: { analysis: exploratory, imprecise: uncertain } }],
  },
  {
    id: "ovarian-prima-os-negative", kind: "effect", regimen: firstLineRegimen, intervention, situation: withoutHrd(response), outcome: os,
    statement: "In repair-proficient PRIMA patients, there was no clear survival advantage with niraparib versus placebo (hazard ratio 0.93, 95% CI 0.69 to 1.26).",
    evidence: [{ result: "prima-os-negative", direction: "supports", inference: "randomized-subgroup",
      applicability: { analysis: exploratory, imprecise: uncertain, subgroup: "This group was outside the formal survival testing sequence." } }],
  },
  {
    id: "ovarian-prima-safety", kind: "safety", intervention, situation: response, outcome: { endpoint: "adverse-event" },
    statement: "In PRIMA, grade 3 or higher treatment-emergent events occurred in 73.8% on niraparib versus 23.8% on placebo, and myelodysplastic syndromes or acute myeloid leukaemia in 2.3% versus 1.6%.",
    evidence: [
      { result: "prima-ae", direction: "supports", inference: "rate-description" },
      { result: "prima-mds-aml", direction: "supports", inference: "rate-description", overlapNote: "These diagnoses were tracked separately in the same treated population and cannot be added to the total rate." },
    ],
  },
];
