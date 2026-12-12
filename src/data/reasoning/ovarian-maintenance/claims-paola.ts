import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paolaAssay } from "./bindings";
import { afterBev, paolaMutation, paolaNegative, wildType, withHrd } from "./situations";

const arms = { intervention: ["olaparib", "bevacizumab"], comparator: ["bevacizumab"] };
const entry = {
  platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.",
  ovarianGrade: "Other non-mucinous epithelial cancers were eligible in germline BRCA carriers.",
};
const exploratory = "Biomarker analyses were prespecified but exploratory, with no allocation of statistical significance to these comparisons.";
const uncertain = "The interval includes no effect and leaves room for benefit and harm.";

function subgroup(key: string, situation: Situation, pfs: string, os: string, pfsUncertain = false, osUncertain = false): ClaimInput[] {
  const assay = situation.hrdStatus ? paolaAssay : undefined;
  const notes = { ...entry, analysis: exploratory };
  const osLimits: EvidenceLine[] = key === "hrd" ? [
    { result: "paola-os-wt", direction: "disputes", inference: "randomized-subgroup", applicability: notes,
      overlapNote: "The HRD-positive group includes people whose tumours had no BRCA mutation. In that subset, the survival interval includes no effect." },
  ] : [];
  return [
    {
      ...arms, situation, assay, id: `ovarian-paola-pfs-${key}`, kind: "effect", statement: pfs,
      outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
      evidence: [{ result: `paola-pfs-${key}-2023`, direction: "supports", inference: "randomized-subgroup",
        applicability: pfsUncertain ? { ...notes, imprecise: uncertain } : notes }],
    },
    {
      ...arms, situation, assay, id: `ovarian-paola-os-${key}`, kind: "effect", statement: os,
      outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
      evidence: [
        { result: `paola-os-${key}`, direction: "supports", inference: "randomized-subgroup",
          applicability: osUncertain ? { ...notes, imprecise: uncertain } : notes },
        { result: `paola-os-${key}-5y`, direction: "supports", inference: "rate-description",
          applicability: notes, overlapNote: "Five-year survival in the same subgroup at the final survival analysis." },
        ...osLimits,
      ],
    },
  ];
}

export const paolaClaims: ClaimInput[] = [
  {
    ...arms, situation: afterBev, id: "ovarian-paola-pfs", kind: "effect",
    statement: "Across PAOLA-1, adding olaparib to continued bevacizumab delayed progression or death versus bevacizumab alone (updated hazard ratio 0.63, 95% CI 0.53 to 0.74).",
    outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "paola-pfs-itt-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { ...entry, analysis: "The update at final survival analysis was descriptive. The primary analysis had already met its endpoint." } },
      { result: "paola-pfs-negative-2023", direction: "disputes", inference: "randomized-subgroup",
        applicability: { ...entry, analysis: exploratory },
        overlapNote: "The HRD-negative subgroup contributed to the overall PAOLA-1 result. In this subgroup, the trial found no clear delay in progression or death." },
    ],
  },
  {
    ...arms, situation: afterBev, id: "ovarian-paola-os", kind: "effect",
    statement: "Across PAOLA-1, adding olaparib to bevacizumab showed no clear overall survival advantage (hazard ratio 0.92, 95% CI 0.76 to 1.12).",
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    evidence: [{ result: "paola-os-itt", direction: "supports", inference: "randomized-comparison", applicability: { ...entry, imprecise: uncertain } }],
  },
  ...subgroup("hrd", withHrd(afterBev),
    "In HRD-positive disease, the updated PAOLA-1 hazard ratio for progression or death with olaparib plus bevacizumab versus bevacizumab alone was 0.41 (95% CI 0.32 to 0.54).",
    "In the exploratory HRD-positive subgroup, five-year survival was 65.5% with added olaparib versus 48.4% with bevacizumab alone (hazard ratio 0.62, 95% CI 0.45 to 0.85)."),
  ...subgroup("brca", paolaMutation(afterBev),
    "With a tumour BRCA mutation, adding olaparib to bevacizumab favoured longer progression-free survival in PAOLA-1 (updated hazard ratio 0.45, 95% CI 0.32 to 0.64).",
    "With a tumour BRCA mutation, exploratory five-year survival was 73.2% with added olaparib versus 53.8% with bevacizumab alone (hazard ratio 0.60, 95% CI 0.39 to 0.93)."),
  ...subgroup("wt", wildType(afterBev),
    "In HRD-positive tumours without a BRCA mutation, adding olaparib to bevacizumab favoured longer progression-free survival (updated hazard ratio 0.47, 95% CI 0.32 to 0.7).",
    "In HRD-positive tumours without a BRCA mutation, five-year survival was 54.7% with added olaparib versus 44.2% with bevacizumab alone, with an uncertain survival effect (hazard ratio 0.71, 95% CI 0.45 to 1.13).", false, true),
  ...subgroup("negative", paolaNegative(afterBev),
    "In HRD-negative disease, PAOLA-1 showed no clear delay in progression or death with added olaparib (updated hazard ratio 1.01, 95% CI 0.77 to 1.33).",
    "In HRD-negative disease, five-year survival was 25.7% with added olaparib versus 32.3% with bevacizumab alone, with an uncertain survival effect (hazard ratio 1.19, 95% CI 0.88 to 1.63).", true, true),
  {
    ...arms, situation: afterBev, id: "ovarian-paola-marrow", kind: "safety", outcome: { endpoint: "adverse-event" },
    statement: "By the final survival analysis, PAOLA-1 reported myelodysplastic syndrome, acute myeloid leukaemia or aplastic anaemia in 1.7% with added olaparib versus 2.2% with bevacizumab alone.",
    evidence: [{ result: "paola-marrow-2022", direction: "supports", inference: "rate-description", applicability: entry }],
  },
];
